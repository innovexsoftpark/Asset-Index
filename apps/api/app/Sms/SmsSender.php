<?php

namespace App\Sms;

use App\Jobs\SendSmsBatch;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsMessage;
use App\Models\Sms\SmsProvider;
use App\Models\Sms\SmsSenderId;
use App\Sms\Gateways\GatewayManager;
use Illuminate\Validation\ValidationException;

/** Queues single messages (tests, direct sends and automations). Campaigns use StartCampaign. */
class SmsSender
{
    public function __construct(private GatewayManager $gateways, private ContactBook $book) {}

    /**
     * @param  array{contact?: SmsContact|null, campaign_id?: int|null, automation_id?: int|null, provider?: SmsProvider|null,
     *               sender?: SmsSenderId|null, created_by?: int|null, branch_id?: int|null, is_test?: bool,
     *               idempotency_key?: string|null, delay_minutes?: int}  $opts
     */
    public function queue(string $rawPhone, string $body, string $type, array $opts = []): SmsMessage
    {
        $phone = PhoneNumber::normalize($rawPhone);
        if (! $phone) {
            throw ValidationException::withMessages(['phone' => 'This is not a valid Bangladesh mobile number.']);
        }
        if (trim($body) === '') {
            throw ValidationException::withMessages(['body' => 'The message is empty.']);
        }

        $contact = $opts['contact'] ?? SmsContact::where('phone', $phone)->first();
        $isTest = (bool) ($opts['is_test'] ?? false);

        if ($this->book->isSuppressed($phone)) {
            throw ValidationException::withMessages(['phone' => 'This number asked not to get SMS from us (suppression list).']);
        }
        if ($type === 'promotional' && ! $isTest && $contact?->consent_status !== 'granted') {
            throw ValidationException::withMessages(['phone' => 'Promotional SMS needs the customer\'s recorded consent.']);
        }
        if ($contact?->consent_status === 'revoked' && ! $isTest) {
            throw ValidationException::withMessages(['phone' => 'This customer withdrew consent for SMS.']);
        }

        [$provider, $sender] = $this->route($opts['provider'] ?? null, $opts['sender'] ?? null);
        $count = SegmentCounter::count($body);
        $this->assertRate($provider, $sender, $count['encoding']);

        $message = SmsMessage::create([
            'campaign_id' => $opts['campaign_id'] ?? null,
            'automation_id' => $opts['automation_id'] ?? null,
            'contact_id' => $contact?->id,
            'phone' => $phone,
            'body' => $body,
            'type' => $type,
            'encoding' => $count['encoding'],
            'segments' => max(1, $count['segments']),
            'status' => 'queued',
            'provider_id' => $provider->id,
            'sender_id' => $sender?->id,
            'is_test' => $isTest,
            'created_by' => $opts['created_by'] ?? null,
            'branch_id' => $opts['branch_id'] ?? $contact?->branch_id,
            'idempotency_key' => $opts['idempotency_key'] ?? null,
        ]);

        $job = new SendSmsBatch([$message->id]);
        $delay = (int) ($opts['delay_minutes'] ?? 0);
        dispatch($delay > 0 ? $job->delay(now()->addMinutes($delay)) : $job);

        return $message;
    }

    /** @return array{0: SmsProvider, 1: SmsSenderId|null} */
    public function route(?SmsProvider $provider, ?SmsSenderId $sender): array
    {
        $provider ??= $sender?->provider ?? $this->gateways->defaultProvider();
        if (! $provider->is_active) {
            throw ValidationException::withMessages(['provider_id' => "{$provider->name} is switched off."]);
        }
        $sender ??= $provider->senderIds()->where('approved', true)->orderByDesc('is_default')->first();
        if ($sender && $sender->provider_id !== $provider->id) {
            throw ValidationException::withMessages(['sender_id' => 'This sender ID belongs to another provider.']);
        }

        return [$provider, $sender];
    }

    /** Real sending is refused until the owner has entered the real rate, so every SMS has a true cost. */
    public function assertRate(SmsProvider $provider, ?SmsSenderId $sender, string $encoding): void
    {
        if ($provider->isDemo()) {
            return;
        }
        if (! $sender) {
            throw ValidationException::withMessages(['sender_id' => "Add an approved sender ID for {$provider->name} first."]);
        }
        if ($sender->rateFor($encoding) === null) {
            $kind = $encoding === 'unicode' ? 'Bangla (Unicode)' : 'English (GSM)';
            throw ValidationException::withMessages(['sender_id' => "Enter the {$kind} rate per SMS for {$sender->sender_id} before sending."]);
        }
    }
}
