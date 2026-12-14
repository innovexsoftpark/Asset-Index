<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Models\HomeLoanRequest;
use App\Models\Inquiry;
use App\Models\Lead;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsContactGroup;
use App\Sms\ContactBook;
use App\Sms\ContactImport;
use App\Sms\PhoneNumber;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** SMS contact book: list, add, edit, import, export and consent. */
class SmsContactController extends Controller
{
    public function __construct(private ContactBook $book) {}

    public function index(Request $request): JsonResponse
    {
        $contacts = $this->filtered($request)->with('groups:id,name')->orderByDesc('id')
            ->paginate(min(100, (int) $request->query('per_page', 25)));

        return response()->json($contacts);
    }

    public function show(Request $request, SmsContact $contact): JsonResponse
    {
        $this->authorizeContact($request, $contact);
        $contact->load(['groups:id,name', 'consentRecords' => fn ($q) => $q->latest()->limit(50)]);

        return response()->json([
            'contact' => $contact,
            'messages' => $contact->messages()->latest()->limit(50)
                ->get(['id', 'campaign_id', 'automation_id', 'body', 'type', 'status', 'segments', 'cost', 'is_test', 'created_at', 'delivered_at', 'error']),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $phone = PhoneNumber::normalize($data['phone']);
        if (SmsContact::where('phone', $phone)->exists()) {
            throw ValidationException::withMessages(['phone' => 'This number is already in the contact book.']);
        }
        $data['branch_id'] ??= $request->user()->branch_id;
        $data['owner_id'] ??= $request->user()->id;
        [$contact] = $this->book->upsert($data);
        $this->applyConsent($request, $contact, $data);
        $this->syncGroups($request, $contact, $data['group_ids'] ?? null);

        return response()->json($contact->fresh('groups'), 201);
    }

    public function update(Request $request, SmsContact $contact): JsonResponse
    {
        $this->authorizeContact($request, $contact);
        $data = $this->validated($request, $contact);
        $fields = collect($data)->except(['consent', 'consent_evidence', 'group_ids'])->all();
        if (isset($fields['phone'])) {
            $fields['phone'] = PhoneNumber::normalize($fields['phone']);
        }
        $contact->update($fields);
        $this->applyConsent($request, $contact, $data);
        $this->syncGroups($request, $contact, $data['group_ids'] ?? null);

        return response()->json($contact->fresh('groups'));
    }

    public function destroy(Request $request, SmsContact $contact): JsonResponse
    {
        $this->authorizeContact($request, $contact);
        $contact->delete();

        return response()->json(null, 204);
    }

    /** Consent is changed only here, with the evidence, and every change is recorded. */
    public function consent(Request $request, SmsContact $contact): JsonResponse
    {
        $this->authorizeContact($request, $contact);
        $data = $request->validate([
            'action' => ['required', Rule::in(['grant', 'revoke'])],
            'evidence' => ['required_if:action,grant', 'nullable', 'string', 'max:500'],
        ]);
        $data['action'] === 'grant'
            ? $this->book->grant($contact, 'staff', $data['evidence'], $request->user(), $request->ip())
            : $this->book->revoke($contact, 'staff', $data['evidence'] ?? 'Revoked by staff', $request->user(), $request->ip());

        return response()->json($contact->fresh());
    }

    /** CSV or Excel (.xlsx) import with a report of added, updated, duplicate and invalid rows. */
    public function import(Request $request): JsonResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:csv,txt,xlsx'],
            'category' => ['nullable', Rule::in(SmsContact::CATEGORIES)],
            'group_id' => ['nullable', 'integer', 'exists:sms_contact_groups,id'],
            'consent_basis' => ['nullable', 'string', 'max:500'],
            'dry_run' => ['sometimes', 'boolean'],
        ]);

        $rows = ContactImport::read($request->file('file'));
        $report = ['rows' => count($rows), 'created' => 0, 'updated' => 0, 'duplicates_in_file' => 0, 'invalid' => 0,
            'consent_granted' => 0, 'errors' => []];
        $seen = [];
        $dry = (bool) ($data['dry_run'] ?? false);

        DB::transaction(function () use ($rows, $data, $request, $dry, &$report, &$seen) {
            foreach ($rows as $i => $row) {
                $line = $i + 2; // row 1 is the header
                $phone = PhoneNumber::normalize($row['phone'] ?? null);
                if (! $phone) {
                    $report['invalid']++;
                    if (count($report['errors']) < 200) {
                        $report['errors'][] = ['row' => $line, 'phone' => $row['phone'] ?? '', 'error' => 'Not a valid Bangladesh mobile number'];
                    }

                    continue;
                }
                if (isset($seen[$phone])) {
                    $report['duplicates_in_file']++;

                    continue;
                }
                $seen[$phone] = true;
                $category = in_array($row['category'] ?? null, SmsContact::CATEGORIES, true) ? $row['category'] : ($data['category'] ?? null);
                $interest = in_array($row['interest'] ?? null, SmsContact::INTERESTS, true) ? $row['interest'] : null;
                if ($dry) {
                    SmsContact::where('phone', $phone)->exists() ? $report['updated']++ : $report['created']++;

                    continue;
                }
                [$contact, $result] = $this->book->upsert([
                    'phone' => $phone, 'name' => $row['name'] ?? null, 'email' => $row['email'] ?? null,
                    'category' => $category, 'location' => $row['location'] ?? null, 'interest' => $interest,
                    'budget_min' => is_numeric($row['budget_min'] ?? null) ? (int) $row['budget_min'] : null,
                    'budget_max' => is_numeric($row['budget_max'] ?? null) ? (int) $row['budget_max'] : null,
                    'notes' => $row['notes'] ?? null, 'branch_id' => $request->user()->branch_id,
                    'owner_id' => $request->user()->id, 'source_type' => 'import',
                ]);
                $report[$result]++;
                if (! empty($data['group_id'])) {
                    $contact->groups()->syncWithoutDetaching([$data['group_id']]);
                }
                // A declared basis grants consent only to contacts with no recorded choice yet; a "no" is never overwritten.
                if (! empty($data['consent_basis']) && $contact->consent_status === 'unknown') {
                    $this->book->grant($contact, 'import', $data['consent_basis'], $request->user(), $request->ip());
                    $report['consent_granted']++;
                }
            }
        });

        return response()->json($report + ['dry_run' => $dry]);
    }

    public function export(Request $request): StreamedResponse
    {
        $query = $this->filtered($request)->orderBy('id');
        $name = 'sms-contacts-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['phone', 'name', 'email', 'category', 'location', 'interest', 'budget_min', 'budget_max', 'consent_status', 'opted_out_at', 'created_at']);
            foreach ($query->lazyById(1000) as $c) {
                fputcsv($out, array_map([self::class, 'csvSafe'], [$c->phone, $c->name, $c->email, $c->category, $c->location, $c->interest,
                    $c->budget_min, $c->budget_max, $c->consent_status, $c->opted_out_at, $c->created_at]));
            }
            fclose($out);
        }, $name, ['Content-Type' => 'text/csv']);
    }

    /** Pull phone numbers from the CRM (leads, enquiries, home loans). Consent stays unknown: transactional SMS only. */
    public function importCrm(Request $request): JsonResponse
    {
        $data = $request->validate(['sources' => ['required', 'array'], 'sources.*' => [Rule::in(['leads', 'inquiries', 'home_loans'])]]);
        $report = ['created' => 0, 'updated' => 0, 'invalid' => 0];
        $branch = $request->user()->hasPermission('sms.all-branches') ? null : $request->user()->branch_id;
        $add = function (array $row) use (&$report, $branch) {
            [, $result] = $this->book->upsert($row + ['branch_id' => $branch]);
            $report[$result]++;
        };

        if (in_array('leads', $data['sources'], true)) {
            Lead::whereNotNull('phone')->each(fn ($l) => $add([
                'phone' => $l->phone, 'name' => $l->name, 'email' => $l->email, 'source_type' => 'Lead', 'source_id' => $l->id,
                'category' => ['owner' => 'property_owner', 'agent' => 'agent', 'dealer' => 'car_dealer'][$l->role] ?? 'customer',
            ]));
        }
        if (in_array('inquiries', $data['sources'], true)) {
            Inquiry::with('listing.property', 'listing.location')->whereNotNull('phone')->each(function ($q) use ($add) {
                $car = $q->listing?->vertical === 'car';
                $add([
                    'phone' => $q->phone, 'name' => $q->name, 'email' => $q->email, 'source_type' => 'Inquiry', 'source_id' => $q->id,
                    'category' => $car ? 'car_buyer' : 'property_buyer',
                    'interest' => $car ? 'car' : $q->listing?->property?->type, 'location' => $q->listing?->location?->name,
                ]);
            });
        }
        if (in_array('home_loans', $data['sources'], true)) {
            HomeLoanRequest::whereNotNull('phone')->each(fn ($h) => $add([
                'phone' => $h->phone, 'name' => $h->name, 'email' => $h->email, 'source_type' => 'HomeLoanRequest', 'source_id' => $h->id,
                'category' => 'property_buyer', 'budget_max' => $h->property_price ? (int) $h->property_price : null,
            ]));
        }

        return response()->json($report);
    }

    /** Lists duplicate-looking contacts: same name and same email under different numbers. */
    public function duplicates(Request $request): JsonResponse
    {
        $rows = SmsContact::visibleTo($request->user())->whereNotNull('email')
            ->select('email', DB::raw('count(*) as total'), DB::raw("string_agg(phone, ', ') as phones"))
            ->groupBy('email')->havingRaw('count(*) > 1')->limit(200)->get();

        return response()->json($rows);
    }

    private function filtered(Request $request): Builder
    {
        $q = SmsContact::visibleTo($request->user());
        if ($s = trim((string) $request->query('search'))) {
            $phone = PhoneNumber::normalize($s);
            $q->where(fn ($w) => $w->where('name', 'ilike', "%{$s}%")->orWhere('email', 'ilike', "%{$s}%")
                ->orWhere('phone', 'like', '%'.preg_replace('/\D/', '', $s).'%')->when($phone, fn ($x) => $x->orWhere('phone', $phone)));
        }
        foreach (['category', 'interest', 'consent_status'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        if ($loc = $request->query('location')) {
            $q->where('location', 'ilike', "%{$loc}%");
        }
        if ($g = $request->query('group_id')) {
            $q->whereHas('groups', fn ($w) => $w->where('sms_contact_groups.id', (int) $g));
        }
        if ($request->query('opted_out') !== null) {
            $request->boolean('opted_out') ? $q->whereNotNull('opted_out_at') : $q->whereNull('opted_out_at');
        }

        return $q;
    }

    private function validated(Request $request, ?SmsContact $contact = null): array
    {
        $data = $request->validate([
            'phone' => [$contact ? 'sometimes' : 'required', 'string', 'max:20'],
            'name' => ['nullable', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:160'],
            'category' => ['nullable', Rule::in(SmsContact::CATEGORIES)],
            'location' => ['nullable', 'string', 'max:120'],
            'interest' => ['nullable', Rule::in(SmsContact::INTERESTS)],
            'budget_min' => ['nullable', 'integer', 'min:0'],
            'budget_max' => ['nullable', 'integer', 'min:0', 'gte:budget_min'],
            'tags' => ['nullable', 'array', 'max:20'],
            'tags.*' => ['string', 'max:40'],
            'language' => ['nullable', Rule::in(['en', 'bn'])],
            'notes' => ['nullable', 'string', 'max:2000'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'owner_id' => ['nullable', 'integer', 'exists:users,id'],
            'group_ids' => ['nullable', 'array'],
            'group_ids.*' => ['integer', 'exists:sms_contact_groups,id'],
            'consent' => ['nullable', Rule::in(['grant', 'revoke'])],
            'consent_evidence' => ['required_if:consent,grant', 'nullable', 'string', 'max:500'],
        ]);
        if (isset($data['phone'])) {
            $phone = PhoneNumber::normalize($data['phone']);
            if (! $phone) {
                throw ValidationException::withMessages(['phone' => 'Enter a valid Bangladesh mobile number, for example 01712-345678.']);
            }
            if ($contact && SmsContact::where('phone', $phone)->where('id', '!=', $contact->id)->exists()) {
                throw ValidationException::withMessages(['phone' => 'Another contact already has this number.']);
            }
        }
        // Staff tied to one branch cannot move contacts to another branch.
        $user = $request->user();
        if (! $user->hasPermission('sms.all-branches') && $user->branch_id) {
            $data['branch_id'] = $user->branch_id;
        }

        return $data;
    }

    private function applyConsent(Request $request, SmsContact $contact, array $data): void
    {
        if (($data['consent'] ?? null) === 'grant') {
            $this->book->grant($contact, 'staff', $data['consent_evidence'], $request->user(), $request->ip());
        } elseif (($data['consent'] ?? null) === 'revoke') {
            $this->book->revoke($contact, 'staff', $data['consent_evidence'] ?? 'Revoked by staff', $request->user(), $request->ip());
        }
    }

    private function syncGroups(Request $request, SmsContact $contact, ?array $ids): void
    {
        if ($ids !== null) {
            $allowed = SmsContactGroup::visibleTo($request->user())->whereIn('id', $ids)->pluck('id');
            $contact->groups()->sync($allowed);
        }
    }

    private function authorizeContact(Request $request, SmsContact $contact): void
    {
        abort_unless(SmsContact::visibleTo($request->user())->whereKey($contact->id)->exists(), 404);
    }

    /** Stops a spreadsheet from running a cell as a formula. */
    public static function csvSafe($value): string
    {
        $v = (string) $value;

        return $v !== '' && in_array($v[0], ['=', '+', '-', '@', "\t", "\r"], true) && ! preg_match('/^\+880\d+$/', $v) ? "'".$v : $v;
    }
}
