<?php

namespace App\Models\Sms;

use App\Models\Contact;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A contact as the SMS module sees it: only contacts with a phone number.
 * The rows live in the shared contacts table (see App\Models\Contact).
 */
class SmsContact extends Contact
{
    protected static function booted(): void
    {
        static::addGlobalScope('has_phone', fn (Builder $q) => $q->whereNotNull('contacts.phone'));
    }

    public function messages(): HasMany
    {
        return $this->hasMany(SmsMessage::class, 'contact_id');
    }
}
