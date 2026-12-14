<?php

namespace App\Sms;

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

        $fields = array_intersect_key($data, array_flip([
            'name', 'email', 'category', 'branch_id', 'owner_id', 'location', 'interest', 'budget_min', 'budget_max',
            'tags', 'language', 'source_type', 'source_id', 'notes',
        ]));
        $fields = array_filter($fields, fn ($v) => $v !== null && $v !== '' && $v !== []);

        $contact = SmsContact::where('phone', $phone)->first();
        if (! $contact) {
            $contact = SmsContact::create(['phone' => $phone, ...$fields]);

            return [$contact, 'created'];
        }

        $missing = array_filter($fields, fn ($v, $k) => blank($contact->{$k}) || ($k === 'category' && $contact->category === 'customer'), ARRAY_FILTER_USE_BOTH);
        if ($missing) {
            $contact->fill($missing)->save();
        }

        return [$contact, 'updated'];
    }

    public function grant(SmsContact $contact, string $source, ?string $evidence = null, ?User $by = null, ?string $ip = null): void
    {
        DB::transaction(function () use ($contact, $source, $evidence, $by, $ip) {
            $contact->update(['consent_status' => 'granted', 'consent_at' => now(), 'opted_out_at' => null]);
            SmsSuppression::where('phone', $contact->phone)->where('reason', 'opt_out')->delete();
            $this->record($contact, 'granted', $source, $evidence, $by, $ip);
        });
    }

    /** Opting out also puts the number on the suppression list, so nothing promotional reaches it. */
    public function revoke(SmsContact|string $contact, string $source, ?string $evidence = null, ?User $by = null, ?string $ip = null): void
    {
        $phone = $contact instanceof SmsContact ? $contact->phone : PhoneNumber::normalize($contact);
        if (! $phone) {
            return;
        }
        $model = $contact instanceof SmsContact ? $contact : SmsContact::where('phone', $phone)->first();

        DB::transaction(function () use ($model, $phone, $source, $evidence, $by, $ip) {
            $model?->update(['consent_status' => 'revoked', 'opted_out_at' => now()]);
            SmsSuppression::updateOrCreate(['phone' => $phone], ['reason' => 'opt_out', 'note' => $evidence, 'created_by' => $by?->id]);
            SmsConsentRecord::create([
                'contact_id' => $model?->id, 'phone' => $phone, 'action' => 'revoked', 'source' => $source,
                'evidence' => $evidence, 'recorded_by' => $by?->id, 'ip' => $ip,
            ]);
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

    private function record(SmsContact $contact, string $action, string $source, ?string $evidence, ?User $by, ?string $ip): void
    {
        SmsConsentRecord::create([
            'contact_id' => $contact->id, 'phone' => $contact->phone, 'action' => $action, 'source' => $source,
            'evidence' => $evidence, 'recorded_by' => $by?->id, 'ip' => $ip,
        ]);
    }
}
