<?php

namespace App\Sms;

use App\Models\Contact;
use App\Models\Marketing\ContactActivity;
use App\Models\Marketing\EmailSuppression;
use App\Models\Sms\SmsConsentRecord;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsSuppression;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Adds contacts and keeps their consent and opt-out state honest. */
class ContactBook
{
    /**
     * Adds a number or fills in what was missing on an existing one. Existing
     * values are never overwritten here, and consent is never changed.
     *
     * @return array{0: SmsContact|null, 1: string} [contact, created|updated|invalid]
     */
    public function upsert(array $data): array
    {
        $phone = PhoneNumber::normalize($data['phone'] ?? null);
        if (! $phone) {
            return [null, 'invalid'];
        }
        [$contact, $result] = $this->upsertContact(['phone' => $phone] + $data);

        return [$contact ? SmsContact::find($contact->id) : null, $result];
    }

    /**
     * Channel-neutral version: the contact is found by phone first, then by
     * email. A contact known only by email gets the phone added, so one person
     * stays one contact. Needs a valid phone or a valid email.
     *
     * @return array{0: Contact|null, 1: string} [contact, created|updated|invalid]
     */
    public function upsertContact(array $data): array
    {
        $phone = PhoneNumber::normalize($data['phone'] ?? null);
        $email = self::normalizeEmail($data['email'] ?? null);
        if (! $phone && ! $email) {
            return [null, 'invalid'];
        }

        $fields = array_intersect_key($data, array_flip([
            'name', 'category', 'branch_id', 'owner_id', 'location', 'interest', 'budget_min', 'budget_max',
            'tags', 'language', 'source_type', 'source_id', 'notes', 'birthday',
        ]));
        if ($email) {
            $fields['email'] = $email;
        }
        $fields = array_filter($fields, fn ($v) => $v !== null && $v !== '' && $v !== []);

        $contact = $phone ? Contact::where('phone', $phone)->first() : null;
        if (! $contact && $email) {
            // Only a contact with no phone, or the same phone, may be matched by email.
            $contact = Contact::withEmail($email)->whereNull('phone')->orderBy('id')->first()
                ?? (! $phone ? Contact::withEmail($email)->orderBy('id')->first() : null);
        }
        if (! $contact) {
            $contact = Contact::create(array_filter(['phone' => $phone]) + $fields);
            $source = $data['source_type'] ?? 'manual';
            ContactActivity::log($contact, $source === 'import' ? 'imported' : 'created', 'Contact added ('.str_replace('_', ' ', $source).')');

            return [$contact, 'created'];
        }

        $missing = array_filter($fields, fn ($v, $k) => blank($contact->{$k}) || ($k === 'category' && $contact->category === 'customer'), ARRAY_FILTER_USE_BOTH);
        if ($phone && ! $contact->phone) {
            $missing['phone'] = $phone;
        }
        if ($missing) {
            $contact->fill($missing)->save();
        }

        return [$contact, 'updated'];
    }

    public static function normalizeEmail(?string $email): ?string
    {
        $email = trim((string) $email);

        return $email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : null;
    }

    /** Records a "yes" to marketing email, with the evidence. */
    public function grantEmail(Contact $contact, string $source, ?string $evidence = null, ?User $by = null, ?string $ip = null): void
    {
        abort_unless($contact->email, 422, 'This contact has no email address.');
        DB::transaction(function () use ($contact, $source, $evidence, $by, $ip) {
            $contact->update(['email_consent_status' => 'granted', 'email_consent_at' => now(), 'email_opted_out_at' => null]);
            EmailSuppression::where('email', mb_strtolower($contact->email))->where('reason', 'opt_out')->delete();
            $this->record($contact, 'granted', $source, $evidence, $by, $ip, 'email');
        });
    }

    /** Opting out of email puts the address on the email suppression list. */
    public function revokeEmail(Contact $contact, string $source, ?string $evidence = null, ?User $by = null, ?string $ip = null): void
    {
        abort_unless($contact->email, 422, 'This contact has no email address.');
        DB::transaction(function () use ($contact, $source, $evidence, $by, $ip) {
            $contact->update(['email_consent_status' => 'revoked', 'email_opted_out_at' => now()]);
            EmailSuppression::updateOrCreate(['email' => mb_strtolower($contact->email)], ['reason' => 'opt_out', 'note' => $evidence, 'created_by' => $by?->id]);
            $this->record($contact, 'revoked', $source, $evidence, $by, $ip, 'email');
        });
    }

    public function grant(Contact $contact, string $source, ?string $evidence = null, ?User $by = null, ?string $ip = null): void
    {
        abort_unless($contact->phone, 422, 'This contact has no phone number.');
        DB::transaction(function () use ($contact, $source, $evidence, $by, $ip) {
            $contact->update(['consent_status' => 'granted', 'consent_at' => now(), 'opted_out_at' => null]);
            SmsSuppression::where('phone', $contact->phone)->where('reason', 'opt_out')->delete();
            $this->record($contact, 'granted', $source, $evidence, $by, $ip);
        });
    }

    /** Opting out also puts the number on the suppression list, so nothing promotional reaches it. */
    public function revoke(Contact|string $contact, string $source, ?string $evidence = null, ?User $by = null, ?string $ip = null): void
    {
        $phone = $contact instanceof Contact ? $contact->phone : PhoneNumber::normalize($contact);
        if (! $phone) {
            return;
        }
        $model = $contact instanceof Contact ? $contact : SmsContact::where('phone', $phone)->first();

        DB::transaction(function () use ($model, $phone, $source, $evidence, $by, $ip) {
            $model?->update(['consent_status' => 'revoked', 'opted_out_at' => now()]);
            SmsSuppression::updateOrCreate(['phone' => $phone], ['reason' => 'opt_out', 'note' => $evidence, 'created_by' => $by?->id]);
            SmsConsentRecord::create([
                'contact_id' => $model?->id, 'channel' => 'sms', 'phone' => $phone, 'action' => 'revoked', 'source' => $source,
                'evidence' => $evidence, 'recorded_by' => $by?->id, 'ip' => $ip,
            ]);
            if ($model) {
                ContactActivity::log($model, 'consent', 'SMS consent withdrawn ('.$source.')', 'sms', null, $by?->id);
            }
        });
    }

    public function isSuppressed(string $phone): bool
    {
        return SmsSuppression::where('phone', $phone)->exists();
    }

    /** True when the text a customer sent back is an opt-out keyword. */
    public function isOptOut(string $text): bool
    {
        $normalized = mb_strtoupper(trim(preg_replace('/\s+/u', ' ', $text)));

        return in_array($normalized, array_map('mb_strtoupper', config('sms.opt_out_keywords')), true);
    }

    private function record(Contact $contact, string $action, string $source, ?string $evidence, ?User $by, ?string $ip, string $channel = 'sms'): void
    {
        SmsConsentRecord::create([
            'contact_id' => $contact->id, 'channel' => $channel,
            'phone' => $channel === 'sms' ? $contact->phone : null, 'email' => $channel === 'email' ? $contact->email : null,
            'action' => $action, 'source' => $source, 'evidence' => $evidence, 'recorded_by' => $by?->id, 'ip' => $ip,
        ]);
        $label = $channel === 'sms' ? 'SMS' : 'Email';
        ContactActivity::log($contact, 'consent', $label.' consent '.($action === 'granted' ? 'given' : 'withdrawn').' ('.$source.')', $channel, null, $by?->id);
    }
}
