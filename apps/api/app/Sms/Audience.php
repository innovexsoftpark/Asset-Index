<?php

namespace App\Sms;

use App\Models\Sms\SmsContact;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

/**
 * Turns the composer's audience choices into a contact query.
 *
 * audience = {
 *   mode: all | groups | contacts,
 *   group_ids: int[], contact_ids: int[],
 *   categories: string[], interests: string[], locations: string[],
 *   budget_min: int|null, budget_max: int|null, branch_id: int|null, owner_id: int|null
 * }
 */
class Audience
{
    /** Everyone the filters match, before consent and suppression. */
    public static function matching(array $audience, ?User $viewer = null): Builder
    {
        $q = SmsContact::query();
        if ($viewer) {
            $q->visibleTo($viewer);
        }

        $mode = $audience['mode'] ?? 'all';
        if ($mode === 'groups') {
            $ids = array_map('intval', $audience['group_ids'] ?? []);
            $q->whereHas('groups', fn ($g) => $g->whereIn('sms_contact_groups.id', $ids ?: [0]));
        } elseif ($mode === 'contacts') {
            $q->whereIn('id', array_map('intval', $audience['contact_ids'] ?? []) ?: [0]);
        }

        if (! empty($audience['categories'])) {
            $q->whereIn('category', $audience['categories']);
        }
        if (! empty($audience['interests'])) {
            $q->whereIn('interest', $audience['interests']);
        }
        if (! empty($audience['locations'])) {
            $q->where(function ($w) use ($audience) {
                foreach ($audience['locations'] as $loc) {
                    $w->orWhere('location', 'ilike', '%'.str_replace(['%', '_'], ['\%', '\_'], $loc).'%');
                }
            });
        }
        // A contact's budget range must overlap the range asked for.
        if (! empty($audience['budget_min'])) {
            $q->where(fn ($w) => $w->whereNull('budget_max')->orWhere('budget_max', '>=', (int) $audience['budget_min']));
        }
        if (! empty($audience['budget_max'])) {
            $q->where(fn ($w) => $w->whereNull('budget_min')->orWhere('budget_min', '<=', (int) $audience['budget_max']));
        }
        if (! empty($audience['branch_id'])) {
            $q->where('branch_id', (int) $audience['branch_id']);
        }
        if (! empty($audience['owner_id'])) {
            $q->where('owner_id', (int) $audience['owner_id']);
        }

        return $q;
    }

    /** Only the contacts the law and their own wishes allow us to message. */
    public static function eligible(array $audience, string $type, ?User $viewer = null): Builder
    {
        return self::applyEligibility(self::matching($audience, $viewer), $type);
    }

    public static function applyEligibility(Builder $q, string $type): Builder
    {
        $q->whereNull('opted_out_at')
            ->whereNotExists(fn ($s) => $s->from('sms_suppression_list')->whereColumn('sms_suppression_list.phone', 'sms_contacts.phone'));

        if ($type === 'promotional') {
            $q->where('consent_status', 'granted');
        } else {
            $q->where('consent_status', '!=', 'revoked');
        }

        return $q;
    }

    /** @return array{matched: int, eligible: int, no_consent: int, suppressed: int} */
    public static function breakdown(array $audience, string $type, ?User $viewer = null): array
    {
        $matched = self::matching($audience, $viewer)->count();
        $suppressed = self::matching($audience, $viewer)->where(fn ($w) => $w->whereNotNull('opted_out_at')
            ->orWhereExists(fn ($s) => $s->from('sms_suppression_list')->whereColumn('sms_suppression_list.phone', 'sms_contacts.phone')))->count();
        $eligible = self::eligible($audience, $type, $viewer)->count();

        return [
            'matched' => $matched,
            'eligible' => $eligible,
            'suppressed' => $suppressed,
            'no_consent' => max(0, $matched - $suppressed - $eligible),
        ];
    }
}
