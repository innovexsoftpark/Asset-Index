<?php

namespace App\Models\Sms;

use App\Models\Branch;
use App\Models\Concerns\Auditable;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** One phone number we may message. The phone is always +8801XXXXXXXXX. */
class SmsContact extends Model
{
    use Auditable;

    public const CATEGORIES = [
        'customer', 'property_buyer', 'land_buyer', 'plot_buyer', 'flat_buyer', 'house_buyer', 'car_buyer',
        'car_seller', 'property_owner', 'car_dealer', 'agent', 'b2b_partner', 'investor', 'employee', 'other',
    ];

    public const INTERESTS = ['land', 'plot', 'flat', 'house', 'commercial', 'car'];

    public const CONSENT = ['unknown', 'granted', 'revoked'];

    protected $fillable = [
        'phone', 'name', 'email', 'category', 'branch_id', 'owner_id', 'location', 'interest', 'budget_min', 'budget_max',
        'tags', 'consent_status', 'consent_at', 'opted_out_at', 'language', 'source_type', 'source_id', 'notes',
    ];

    protected function casts(): array
    {
        return ['tags' => 'array', 'consent_at' => 'datetime', 'opted_out_at' => 'datetime'];
    }

    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(SmsContactGroup::class, 'sms_group_members', 'contact_id', 'group_id');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(SmsMessage::class, 'contact_id');
    }

    public function consentRecords(): HasMany
    {
        return $this->hasMany(SmsConsentRecord::class, 'contact_id');
    }

    /** Contacts the user may see: their branch only, unless they work across branches. */
    public function scopeVisibleTo(Builder $q, User $user): Builder
    {
        if ($user->hasPermission('sms.all-branches') || ! $user->branch_id) {
            return $q;
        }

        return $q->where('branch_id', $user->branch_id);
    }
}
