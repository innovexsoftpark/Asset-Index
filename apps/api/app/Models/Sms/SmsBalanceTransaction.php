<?php

namespace App\Models\Sms;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SmsBalanceTransaction extends Model
{
    protected $table = 'sms_balance_transactions';

    protected $fillable = ['provider_id', 'type', 'amount', 'sms_credits', 'reference', 'note', 'created_by'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:4'];
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(SmsProvider::class, 'provider_id');
    }
}
