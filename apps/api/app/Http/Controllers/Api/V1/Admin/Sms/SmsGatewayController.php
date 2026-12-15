<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Models\Sms\SmsBalanceTransaction;
use App\Models\Sms\SmsProvider;
use App\Models\Sms\SmsProviderSetting;
use App\Models\Sms\SmsSenderId;
use App\Sms\Gateways\GatewayException;
use App\Sms\Gateways\GatewayManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Providers, credentials, sender IDs, rates and balance.
 *
 * Credentials are write-only: the API says which ones are set, never their
 * values. A provider counts as connected only after a test against the
 * provider succeeded with the credentials as they are now.
 */
class SmsGatewayController extends Controller
{
    public function __construct(private GatewayManager $gateways) {}

    public function index(): JsonResponse
    {
        $providers = SmsProvider::with('settings', 'senderIds')->orderBy('priority')->get()->map(function (SmsProvider $p) {
            $keys = $this->settingKeys($p);

            return $p->only(['id', 'key', 'name', 'is_active', 'is_default', 'priority', 'balance', 'balance_checked_at',
                'last_test_at', 'last_test_ok', 'last_test_message']) + [
                    'demo' => $p->isDemo(),
                    'connected' => $p->isConnected(),
                    'settings' => collect($keys)->mapWithKeys(fn ($k) => [$k => [
                        'set' => filled($p->setting($k)),
                        'from' => $p->settings->firstWhere('key', $k) ? 'dashboard' : (filled(config("sms.providers.{$p->key}.{$k}")) ? 'server' : null),
                        // Addresses are not secret; tokens and keys are never returned.
                        'value' => $k === 'api_url' ? $p->setting($k) : null,
                    ]]),
                    'missing' => $this->gateways->for($p)->missingSettings(),
                    'sender_ids' => $p->senderIds,
                ];
        });

        return response()->json([
            'providers' => $providers,
            'webhooks' => [
                'token_set' => filled(config('sms.webhook_token')),
                'delivery_path' => '/api/v1/sms/webhooks/{provider}/delivery?token=…',
                'inbound_path' => '/api/v1/sms/webhooks/{provider}/inbound?token=…',
            ],
        ]);
    }

    public function update(Request $request, SmsProvider $provider): JsonResponse
    {
        $data = $request->validate([
            'is_active' => ['sometimes', 'boolean'],
            'is_default' => ['sometimes', 'boolean'],
            'priority' => ['sometimes', 'integer', 'min:0', 'max:99'],
        ]);
        DB::transaction(function () use ($provider, $data) {
            if (! empty($data['is_default'])) {
                SmsProvider::where('id', '!=', $provider->id)->update(['is_default' => false]);
                $data['is_active'] = true;
            }
            $provider->update($data);
        });

        return response()->json($provider->fresh());
    }

    /** Saves credentials encrypted. An empty value removes the dashboard value (the server's env value then applies). */
    public function settings(Request $request, SmsProvider $provider): JsonResponse
    {
        abort_if($provider->isDemo(), 422, 'Demo mode has no settings.');
        $keys = $this->settingKeys($provider);
        $data = $request->validate(['settings' => ['required', 'array'], 'settings.*' => ['nullable', 'string', 'max:500']]);
        foreach ($data['settings'] as $key => $value) {
            if (! in_array($key, $keys, true)) {
                throw ValidationException::withMessages(["settings.{$key}" => "{$provider->name} has no setting {$key}."]);
            }
            if ($key === 'api_url' && filled($value) && ! str_starts_with($value, 'https://')) {
                throw ValidationException::withMessages(['settings.api_url' => 'The API address must start with https://']);
            }
            blank($value)
                ? SmsProviderSetting::where('provider_id', $provider->id)->where('key', $key)->delete()
                : SmsProviderSetting::updateOrCreate(['provider_id' => $provider->id, 'key' => $key], ['value' => $value]);
        }
        // New credentials have not been tested yet.
        $provider->update(['last_test_ok' => null, 'last_test_message' => 'Settings changed. Run the connection test.']);

        return response()->json(['saved' => array_keys($data['settings'])]);
    }

    /** Checks the credentials by asking the provider for the account balance. Nothing is sent. */
    public function test(SmsProvider $provider): JsonResponse
    {
        $provider->load('settings');
        $gateway = $this->gateways->for($provider);
        if ($provider->isDemo()) {
            return response()->json(['ok' => true, 'demo' => true, 'message' => 'Demo mode works. It sends nothing.']);
        }
        if ($missing = $gateway->missingSettings()) {
            $provider->update(['last_test_at' => now(), 'last_test_ok' => false, 'last_test_message' => 'Missing: '.implode(', ', $missing)]);

            return response()->json(['ok' => false, 'message' => 'Missing settings: '.implode(', ', $missing)], 422);
        }
        try {
            $balance = $gateway->balance();
            $provider->update(['last_test_at' => now(), 'last_test_ok' => true, 'last_test_message' => 'Connected. Balance read from the provider.',
                'balance' => $balance, 'balance_checked_at' => now()]);
            SmsBalanceTransaction::create(['provider_id' => $provider->id, 'type' => 'provider_check', 'amount' => (float) $balance, 'note' => 'Balance read during a connection test']);

            return response()->json(['ok' => true, 'balance' => $balance]);
        } catch (GatewayException $e) {
            $message = $e->getMessage();
        } catch (Throwable $e) {
            report($e);
            $message = 'The provider could not be reached.';
        }
        $provider->update(['last_test_at' => now(), 'last_test_ok' => false, 'last_test_message' => substr($message, 0, 250)]);

        return response()->json(['ok' => false, 'message' => $message], 422);
    }

    public function storeSender(Request $request, SmsProvider $provider): JsonResponse
    {
        $sender = $provider->senderIds()->create($this->senderData($request, $provider));
        $this->onlyOneDefault($sender);

        return response()->json($sender, 201);
    }

    public function updateSender(Request $request, SmsSenderId $sender): JsonResponse
    {
        $sender->update($this->senderData($request, $sender->provider, $sender));
        $this->onlyOneDefault($sender);

        return response()->json($sender);
    }

    public function destroySender(SmsSenderId $sender): JsonResponse
    {
        $sender->delete();

        return response()->json(null, 204);
    }

    public function balance(Request $request): JsonResponse
    {
        $q = SmsBalanceTransaction::with('provider:id,name')->orderByDesc('id');
        if ($p = $request->query('provider_id')) {
            $q->where('provider_id', $p);
        }

        return response()->json($q->paginate(50));
    }

    /** Records a purchase of SMS credit (from the provider's invoice) or a correction. */
    public function storeBalance(Request $request): JsonResponse
    {
        $data = $request->validate([
            'provider_id' => ['required', 'integer', 'exists:sms_providers,id'],
            'type' => ['required', Rule::in(['purchase', 'adjustment'])],
            'amount' => ['required', 'numeric', 'between:-10000000,10000000'],
            'sms_credits' => ['nullable', 'integer', 'min:0'],
            'reference' => ['required_if:type,purchase', 'nullable', 'string', 'max:120'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        return response()->json(SmsBalanceTransaction::create($data + ['created_by' => $request->user()->id]), 201);
    }

    private function senderData(Request $request, SmsProvider $provider, ?SmsSenderId $sender = null): array
    {
        abort_if($provider->isDemo(), 422, 'Demo mode has no sender IDs.');
        $req = $sender ? 'sometimes' : 'required';

        return $request->validate([
            'sender_id' => [$req, 'string', 'max:20', Rule::unique('sms_sender_ids')->where('provider_id', $provider->id)->ignore($sender?->id)],
            'type' => [$req, Rule::in(['masking', 'non_masking'])],
            'approved' => ['sometimes', 'boolean'],
            // Taka per SMS segment, as on the provider's price list or invoice.
            'rate_gsm' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'rate_unicode' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'is_default' => ['sometimes', 'boolean'],
        ]);
    }

    private function onlyOneDefault(SmsSenderId $sender): void
    {
        if ($sender->is_default) {
            SmsSenderId::where('provider_id', $sender->provider_id)->where('id', '!=', $sender->id)->update(['is_default' => false]);
        }
    }

    /** @return list<string> */
    private function settingKeys(SmsProvider $provider): array
    {
        return array_values(array_diff(array_keys(config("sms.providers.{$provider->key}", [])), ['name', 'driver']));
    }
}
