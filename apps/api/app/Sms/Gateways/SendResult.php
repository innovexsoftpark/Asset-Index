<?php

namespace App\Sms\Gateways;

/** What a gateway said about one send. */
final class SendResult
{
    public function __construct(
        public readonly bool $ok,
        public readonly ?string $messageId = null,
        public readonly ?float $cost = null, // taka, only when the provider reports it
        public readonly ?string $error = null,
        public readonly bool $retryable = false,
        public readonly bool $demo = false,
    ) {}

    public static function failed(string $error, bool $retryable = false): self
    {
        return new self(false, error: $error, retryable: $retryable);
    }
}
