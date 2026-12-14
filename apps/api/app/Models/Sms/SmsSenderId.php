<?php

namespace App\Models\Sms;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A sender name or number, with the real rate per segment the provider charges for it. */
class SmsSenderId extends Model
{
    use Auditable;

    protected $fillable = ['provider_id', 'sender_id', 'type', 'approved', 'rate_gsm', 'rate_unicode', 'is_default'];

    protected function casts(): array
    {
        return ['approved' => 'boolean', 'is_default' => 'boolean', 'rate_gsm' => 'decimal:4', 'rate_unicode' => 'decimal:4'];
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(SmsProvider::class, 'provider_id');
    }

    /** Taka per segment for this encoding, or null when the owner has not entered the rate. */
    public function rateFor(string $encoding): ?float
    {
        $rate = $encoding === 'unicode' ? $this->rate_unicode : $this->rate_gsm;

        return $rate === null ? null : (float) $rate;
    }
}
