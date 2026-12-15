<?php

namespace App\Sms\Gateways;

use App\Models\Sms\SmsProvider;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Log;

/** Shared bits for gateways that talk HTTP. */
abstract class HttpGateway implements SmsGateway
{
    /** @var list<string> settings the gateway needs */
    protected array $required = [];

    public function __construct(protected SmsProvider $provider) {}

    public function missingSettings(): array
    {
        return array_values(array_filter($this->required, fn ($k) => blank($this->provider->setting($k))));
    }

    protected function setting(string $key): string
    {
        $value = $this->provider->setting($key);
        if (blank($value)) {
            throw new GatewayException("{$this->provider->name}: setting {$key} is not configured.");
        }

        return $value;
    }

    protected function url(string $path): string
    {
        return rtrim($this->setting('api_url'), '/').'/'.ltrim($path, '/');
    }

    /** Runs an HTTP call, turning network trouble into a retryable failure. Secrets never reach the log. */
    protected function attempt(callable $call): Response|SendResult
    {
        try {
            return $call();
        } catch (ConnectionException $e) {
            Log::warning('SMS gateway unreachable', ['provider' => $this->provider->key, 'error' => $e->getMessage()]);

            return SendResult::failed('Could not reach the SMS provider.', retryable: true);
        }
    }

    public function parseInbound(array $payload): ?array
    {
        $phone = $payload['from'] ?? $payload['msisdn'] ?? $payload['sender'] ?? null;
        $text = $payload['text'] ?? $payload['message'] ?? $payload['sms'] ?? null;

        return $phone && $text !== null ? ['phone' => (string) $phone, 'text' => (string) $text] : null;
    }
}
