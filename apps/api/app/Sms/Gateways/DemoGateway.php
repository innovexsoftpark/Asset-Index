<?php

namespace App\Sms\Gateways;

use App\Models\Sms\SmsProvider;

/**
 * Sends nothing. Messages go through the whole queue and are recorded with
 * status "demo", so screens and tests work without a real account. Demo
 * messages are never counted as sent or delivered, and never cost money.
 */
class DemoGateway implements SmsGateway
{
    public function __construct(protected SmsProvider $provider) {}

    public function missingSettings(): array
    {
        return [];
    }

    public function send(string $phone, string $text, ?string $senderId, string $reference): SendResult
    {
        return new SendResult(true, messageId: 'demo-'.$reference, demo: true);
    }

    public function balance(): ?float
    {
        return null;
    }

    public function parseDeliveryReport(array $payload): ?array
    {
        return null;
    }

    public function parseInbound(array $payload): ?array
    {
        $phone = $payload['from'] ?? null;
        $text = $payload['text'] ?? null;

        return $phone && $text !== null ? ['phone' => (string) $phone, 'text' => (string) $text] : null;
    }
}
