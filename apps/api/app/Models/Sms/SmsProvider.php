<?php

namespace App\Models\Sms;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** An SMS gateway account. Secrets live in the environment or encrypted settings, never here. */
class SmsProvider extends Model
{
    use Auditable;

    protected $fillable = ['key', 'name', 'is_active', 'is_default', 'priority', 'balance', 'balance_checked_at', 'last_test_at', 'last_test_ok', 'last_test_message'];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean', 'is_default' => 'boolean', 'last_test_ok' => 'boolean',
            'balance' => 'decimal:4', 'balance_checked_at' => 'datetime', 'last_test_at' => 'datetime',
        ];
    }

    public function settings(): HasMany
    {
        return $this->hasMany(SmsProviderSetting::class, 'provider_id');
    }

    public function senderIds(): HasMany
    {
        return $this->hasMany(SmsSenderId::class, 'provider_id');
    }

    public function isDemo(): bool
    {
        return $this->key === 'demo';
    }

    /** Connected = a real test send or balance check succeeded. Demo is never "connected". */
    public function isConnected(): bool
    {
        return ! $this->isDemo() && $this->last_test_ok === true;
    }

    /** A setting: encrypted database value first, then the server environment (config/sms.php). */
    public function setting(string $key): ?string
    {
        $stored = $this->settings->firstWhere('key', $key)?->value;

        return $stored ?? config("sms.providers.{$this->key}.{$key}");
    }
}
