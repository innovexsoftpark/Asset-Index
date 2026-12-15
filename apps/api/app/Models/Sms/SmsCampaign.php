<?php

namespace App\Models\Sms;

use App\Models\Concerns\Auditable;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SmsCampaign extends Model
{
    use Auditable;

    public const STATUSES = ['draft', 'pending_approval', 'approved', 'rejected', 'scheduled', 'sending', 'paused', 'completed', 'cancelled'];

    /** Statuses in which the text and audience may still be edited. */
    public const EDITABLE = ['draft', 'rejected'];

    protected $fillable = [
        'name', 'description', 'type', 'body', 'template_id', 'listing_id', 'audience', 'provider_id', 'sender_id', 'branch_id',
        'status', 'scheduled_at', 'estimated_recipients', 'estimated_segments', 'estimated_cost', 'total_recipients',
        'created_by', 'approved_by', 'approved_at', 'started_at', 'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'audience' => 'array', 'scheduled_at' => 'datetime', 'approved_at' => 'datetime', 'started_at' => 'datetime',
            'completed_at' => 'datetime', 'estimated_cost' => 'decimal:4',
        ];
    }

    public function messages(): HasMany
    {
        return $this->hasMany(SmsMessage::class, 'campaign_id');
    }

    public function recipients(): HasMany
    {
        return $this->hasMany(SmsCampaignRecipient::class, 'campaign_id');
    }

    public function approvals(): HasMany
    {
        return $this->hasMany(SmsApproval::class, 'campaign_id');
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class);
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

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function scopeVisibleTo(Builder $q, User $user): Builder
    {
        if ($user->hasPermission('sms.all-branches') || ! $user->branch_id) {
            return $q;
        }

        return $q->where('branch_id', $user->branch_id);
    }
}
