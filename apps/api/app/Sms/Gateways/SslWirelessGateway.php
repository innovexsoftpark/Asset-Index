<?php

namespace App\Sms\Gateways;

use App\Sms\PhoneNumber;
use Illuminate\Support\Facades\Http;

/**
 * SSL Wireless "SMS Plus" API (v3).
 *
 * Written from SSL Wireless's public API description; the request and
 * response fields have NOT been tested against a live account yet. Use the
 * "Test connection" button with real credentials before switching it on, and
 * adjust here if the provider's current documentation differs.
 *
 * Settings: api_url, api_token, sid (from the server environment or the
 * encrypted settings table).
 */
class SslWirelessGateway extends HttpGateway
{
    protected array $required = ['api_url', 'api_token', 'sid'];

    public function send(string $phone, string $text, ?string $senderId, string $reference): SendResult
    {
        $response = $this->attempt(fn () => Http::timeout(20)->acceptJson()->post($this->url('api/v3/send-sms'), [
            'api_token' => $this->setting('api_token'),
            'sid' => $senderId ?: $this->setting('sid'),
            'msisdn' => PhoneNumber::forGateway($phone),
            'sms' => $text,
            'csms_id' => $reference,
        ]));
        if ($response instanceof SendResult) {
            return $response;
        }

        if ($response->serverError()) {
            return SendResult::failed('SSL Wireless server error '.$response->status(), retryable: true);
        }

        $json = $response->json() ?? [];
        $info = $json['smsinfo'][0] ?? [];
        if (($json['status'] ?? null) === 'SUCCESS' && ($info['sms_status'] ?? 'SUCCESS') === 'SUCCESS') {
            return new SendResult(true, messageId: (string) ($info['reference_id'] ?? $reference));
        }

        return SendResult::failed(substr((string) ($json['error_message'] ?? $info['status_message'] ?? 'Rejected by SSL Wireless'), 0, 400));
    }

    public function balance(): ?float
    {
        $response = $this->attempt(fn () => Http::timeout(20)->acceptJson()->get($this->url('api/v3/balance'), [
            'api_token' => $this->setting('api_token'),
            'sid' => $this->setting('sid'),
        ]));
        if ($response instanceof SendResult || ! $response->successful()) {
            throw new GatewayException('SSL Wireless did not answer the balance check.');
        }
        $json = $response->json() ?? [];
        $balance = $json['balance'] ?? $json['data']['balance'] ?? null;
        if (! is_numeric($balance)) {
            throw new GatewayException('SSL Wireless answered, but without a balance: '.substr((string) ($json['error_message'] ?? $response->body()), 0, 200));
        }

        return (float) $balance;
    }

    public function parseDeliveryReport(array $payload): ?array
    {
        $id = $payload['csms_id'] ?? $payload['reference_id'] ?? null;
        $status = strtoupper((string) ($payload['status'] ?? $payload['dlr_status'] ?? ''));
        if (! $id || $status === '') {
            return null;
        }

        return ['message_id' => (string) $id, 'status' => in_array($status, ['DELIVERED', 'DELIVRD', 'SUCCESS'], true) ? 'delivered' : 'failed'];
    }
}
