<?php

namespace App\Sms\Gateways;

use App\Sms\PhoneNumber;
use Illuminate\Support\Facades\Http;

/**
 * GreenWeb SMS API.
 *
 * Written from GreenWeb's public API description; NOT yet tested against a
 * live account. Use "Test connection" with real credentials before switching
 * it on. GreenWeb sends from the sender ID set on the account, so the sender
 * chosen here is recorded for costs only.
 *
 * Settings: api_url, api_token.
 */
class GreenWebGateway extends HttpGateway
{
    protected array $required = ['api_url', 'api_token'];

    public function send(string $phone, string $text, ?string $senderId, string $reference): SendResult
    {
        $response = $this->attempt(fn () => Http::timeout(20)->asForm()->post($this->url('api.php?json'), [
            'token' => $this->setting('api_token'),
            'to' => PhoneNumber::forGateway($phone),
            'message' => $text,
        ]));
        if ($response instanceof SendResult) {
            return $response;
        }
        if ($response->serverError()) {
            return SendResult::failed('GreenWeb server error '.$response->status(), retryable: true);
        }

        $row = ($response->json() ?? [])[0] ?? [];
        if (strtoupper((string) ($row['status'] ?? '')) === 'SENT') {
            return new SendResult(true, messageId: (string) ($row['id'] ?? $row['msgid'] ?? $reference));
        }

        return SendResult::failed(substr((string) ($row['statusmsg'] ?? $response->body() ?: 'Rejected by GreenWeb'), 0, 400));
    }

    public function balance(): ?float
    {
        $response = $this->attempt(fn () => Http::timeout(20)->get($this->url('g_api.php'), [
            'token' => $this->setting('api_token'),
            'balance' => '',
            'json' => '',
        ]));
        if ($response instanceof SendResult || ! $response->successful()) {
            throw new GatewayException('GreenWeb did not answer the balance check.');
        }
        $json = $response->json();
        $balance = is_array($json) ? ($json['balance'] ?? $json[0]['response'] ?? null) : trim($response->body());
        if (! is_numeric($balance)) {
            throw new GatewayException('GreenWeb answered, but without a balance: '.substr($response->body(), 0, 200));
        }

        return (float) $balance;
    }

    public function parseDeliveryReport(array $payload): ?array
    {
        $id = $payload['msgid'] ?? $payload['id'] ?? null;
        $status = strtoupper((string) ($payload['status'] ?? ''));
        if (! $id || $status === '') {
            return null;
        }

        return ['message_id' => (string) $id, 'status' => in_array($status, ['DELIVERED', 'DELIVRD'], true) ? 'delivered' : 'failed'];
    }
}
