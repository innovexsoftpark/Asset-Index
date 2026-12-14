<?php

namespace App\Models\Sms;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/** One SMS to one number. "demo" means it went through the demo gateway: nothing was sent. */
class SmsMessage extends Model
{
    public const STATUSES = ['queued', 'sending', 'sent', 'delivered', 'failed', 'cancelled', 'demo'];

    protected $fillable = [
        'campaign_id', 'automation_id', 'contact_id', 'phone', 'body', 'type', 'encoding', 'segments', 'status',
        'provider_id', 'sender_id', 'provider_message_id', 'cost', 'cost_source', 'attempts', 'error', 'is_test',
        'created_by', 'branch_id', 'idempotency_key', 'sent_at', 'delivered_at',
    ];

    protected function casts(): array
    {
        return ['is_test' => 'boolean', 'cost' => 'decimal:4', 'sent_at' => 'datetime', 'delivered_at' => 'datetime'];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(SmsCampaign::class, 'campaign_id');
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(SmsContact::class, 'contact_id');
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(SmsProvider::class, 'provider_id');
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(SmsSenderId::class, 'sender_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function expense(): HasOne
    {
        return $this->hasOne(SmsExpense::class, 'message_id');
    }
}
