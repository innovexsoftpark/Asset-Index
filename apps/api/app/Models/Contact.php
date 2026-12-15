<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use App\Models\Marketing\ContactActivity;
use App\Models\Sms\SmsConsentRecord;
use App\Models\Sms\SmsContactGroup;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * One person or business we may contact by SMS, email or both.
 *
 * The phone is always +8801XXXXXXXXX; the email is stored as typed and
 * compared lower-case. consent_status / consent_at / opted_out_at are the
 * SMS consent; email_consent_status / email_consent_at / email_opted_out_at
 * are the email consent. Each is unknown, granted or revoked.
 */
class Contact extends Model
{
    use Auditable;

    protected $table = 'contacts';

    public const CATEGORIES = [
        'customer', 'property_buyer', 'land_buyer', 'plot_buyer', 'flat_buyer', 'house_buyer', 'car_buyer',
        'car_seller', 'property_owner', 'car_dealer', 'agent', 'b2b_partner', 'investor', 'employee', 'other',
    ];

    public const INTERESTS = ['land', 'plot', 'flat', 'house', 'commercial', 'car'];

    public const CONSENT = ['unknown', 'granted', 'revoked'];

    /** Same defaults as the table, so a contact just created already knows them. */
    protected $attributes = [
        'category' => 'customer',
        'consent_status' => 'unknown',
        'email_consent_status' => 'unknown',
    ];

    protected $fillable = [
        'phone', 'name', 'email', 'category', 'branch_id', 'owner_id', 'location', 'interest', 'budget_min', 'budget_max',
        'tags', 'consent_status', 'consent_at', 'opted_out_at', 'language', 'source_type', 'source_id', 'notes',
        'email_consent_status', 'email_consent_at', 'email_opted_out_at', 'birthday',
    ];

    protected function casts(): array
    {
        return [
            'tags' => 'array', 'consent_at' => 'datetime', 'opted_out_at' => 'datetime',
            'email_consent_at' => 'datetime', 'email_opted_out_at' => 'datetime', 'birthday' => 'date:Y-m-d',
        ];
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

    public function consentRecords(): HasMany
    {
        return $this->hasMany(SmsConsentRecord::class, 'contact_id');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(ContactActivity::class, 'contact_id');
    }

    /** Contacts the user may see: their branch only, unless they work across branches. */
    public function scopeVisibleTo(Builder $q, User $user): Builder
    {
        if ($user->hasPermission('contacts.all-branches') || $user->hasPermission('sms.all-branches') || ! $user->branch_id) {
            return $q;
        }

        return $q->where($this->qualifyColumn('branch_id'), $user->branch_id);
    }

    /** Case-insensitive email match. */
    public function scopeWithEmail(Builder $q, string $email): Builder
    {
        return $q->whereRaw('lower(email) = ?', [mb_strtolower(trim($email))]);
    }
}
