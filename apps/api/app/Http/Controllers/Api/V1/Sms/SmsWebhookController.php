<?php

namespace App\Http\Controllers\Api\V1\Sms;

use App\Http\Controllers\Controller;
use App\Models\Sms\SmsDeliveryReport;
use App\Models\Sms\SmsMessage;
use App\Models\Sms\SmsProvider;
use App\Sms\ContactBook;
use App\Sms\Gateways\GatewayManager;
use App\Sms\PhoneNumber;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Called by the SMS provider, not by staff. The provider must send the shared
 * secret from SMS_WEBHOOK_TOKEN as ?token=...; while that is not set, every
 * call is refused.
 */
class SmsWebhookController extends Controller
{
    public function __construct(private GatewayManager $gateways) {}

    public function delivery(Request $request, string $provider)
    {
        $provider = $this->provider($request, $provider);
        $payload = $request->all();
        $report = $this->gateways->for($provider)->parseDeliveryReport($payload);
        if (! $report) {
            return response()->json(['message' => 'Report not understood.'], 422);
        }

        $id = $report['message_id'];
        $message = SmsMessage::where('provider_message_id', $id)->first();
        if (! $message && preg_match('/^ai(\d+)$/', $id, $m)) {
            $message = SmsMessage::find((int) $m[1]); // our own reference, sent with the message
        }
        if ($message && $message->provider_id !== $provider->id) {
            $message = null; // a report from one provider never changes another provider's message
        }

        DB::transaction(function () use ($message, $provider, $id, $report, $payload) {
            SmsDeliveryReport::create([
                'message_id' => $message?->id, 'provider_id' => $provider->id,
                'provider_message_id' => $id, 'status' => $report['status'], 'payload' => $payload,
            ]);
            // Only a message the gateway accepted can be delivered; demo and cancelled stay as they are.
            if ($message && $message->sent_at && in_array($message->status, ['sent', 'delivered', 'failed'], true)) {
                $message->update($report['status'] === 'delivered'
                    ? ['status' => 'delivered', 'delivered_at' => now(), 'error' => null]
                    : ['status' => 'failed', 'error' => 'The provider reported it as not delivered.']);
            }
        });

        return ['ok' => true, 'matched' => (bool) $message];
    }

    public function inbound(Request $request, string $provider, ContactBook $book)
    {
        $provider = $this->provider($request, $provider);
        $sms = $this->gateways->for($provider)->parseInbound($request->all());
        if (! $sms) {
            return response()->json(['message' => 'Message not understood.'], 422);
        }
        $phone = PhoneNumber::normalize($sms['phone']);
        $optOut = $phone && $book->isOptOut($sms['text']);
        if ($optOut) {
            $book->revoke($phone, 'sms_reply', 'Replied "'.mb_substr(trim($sms['text']), 0, 40).'" via '.$provider->name, ip: $request->ip());
        }

        return ['ok' => true, 'opted_out' => $optOut];
    }

    private function provider(Request $request, string $key): SmsProvider
    {
        $token = (string) config('sms.webhook_token');
        abort_if($token === '', 503, 'SMS webhooks are not set up on this server.');
        abort_unless(hash_equals($token, (string) $request->query('token')), 403);

        return SmsProvider::where('key', $key)->where('key', '!=', 'demo')->firstOrFail();
    }
}
