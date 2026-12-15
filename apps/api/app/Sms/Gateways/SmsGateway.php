<?php

namespace App\Sms\Gateways;

/** One SMS provider API. Each method may throw GatewayException for a problem the admin must fix. */
interface SmsGateway
{
    /** Settings this gateway still needs before it can send (empty = ready). @return list<string> */
    public function missingSettings(): array;

    /** @param string $phone +8801XXXXXXXXX */
    public function send(string $phone, string $text, ?string $senderId, string $reference): SendResult;

    /** Balance in taka as the provider reports it, or null if the provider has no balance API. */
    public function balance(): ?float;

    /**
     * A delivery report posted to our webhook.
     *
     * @return array{message_id: string, status: string}|null status is delivered or failed
     */
    public function parseDeliveryReport(array $payload): ?array;

    /** @return array{phone: string, text: string}|null an SMS a customer sent back to us */
    public function parseInbound(array $payload): ?array;
}
