<?php

namespace App\Http\Controllers\Api\V1\Admin\Marketing;

use App\Http\Controllers\Api\V1\Admin\Sms\SmsContactController;
use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\Marketing\ContactActivity;
use App\Models\Sms\SmsContactGroup;
use App\Models\Sms\SmsMessage;
use App\Sms\ContactBook;
use App\Sms\ContactImport;
use App\Sms\PhoneNumber;
use App\Sms\XlsxWriter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

/**
 * The shared contact list for SMS and email: search, add, edit, import,
 * export, duplicates, consent per channel and the activity timeline.
 */
class ContactController extends Controller
{
    private const EXPORT_COLUMNS = ['id', 'name', 'phone', 'email', 'category', 'location', 'interest', 'budget_min', 'budget_max',
        'tags', 'birthday', 'sms_consent', 'sms_opted_out_at', 'email_consent', 'email_opted_out_at', 'source', 'created_at'];

    public function __construct(private ContactBook $book) {}

    public function index(Request $request): JsonResponse
    {
        $contacts = $this->filtered($request)->with('groups:id,name')->orderByDesc('id')
            ->paginate(min(100, max(1, (int) $request->query('per_page', 25))));

        return response()->json($contacts);
    }

    /** One contact with its groups and a timeline of everything that happened to it. */
    public function show(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeContact($request, $contact);
        $contact->load('groups:id,name', 'owner:id,name', 'branch:id,name');

        $timeline = collect();
        foreach ($contact->activities()->with('user:id,name')->latest('id')->limit(100)->get() as $a) {
            $timeline->push(['at' => $a->created_at, 'type' => $a->type, 'channel' => $a->channel, 'text' => $a->summary, 'by' => $a->user?->name]);
        }
        if ($contact->phone) {
            $messages = SmsMessage::where('contact_id', $contact->id)->latest()->limit(50)
                ->get(['id', 'body', 'type', 'status', 'is_test', 'created_at']);
            foreach ($messages as $m) {
                $timeline->push(['at' => $m->created_at, 'type' => 'sms', 'channel' => 'sms', 'status' => $m->status,
                    'text' => ($m->is_test ? '[test] ' : '').mb_strimwidth($m->body, 0, 160, '…'), 'by' => null]);
            }
        }

        return response()->json([
            'contact' => $contact,
            'timeline' => $timeline->sortByDesc(fn ($e) => $e['at']?->getTimestamp())->values()->take(150),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $this->rejectDuplicate($data);
        $data['branch_id'] ??= $request->user()->branch_id;
        $data['owner_id'] ??= $request->user()->id;
        $data['source_type'] = 'manual';
        [$contact] = $this->book->upsertContact($data);
        $this->applyConsent($request, $contact, $data);
        $this->syncGroups($request, $contact, $data['group_ids'] ?? null);

        return response()->json($contact->fresh('groups'), 201);
    }

    public function update(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeContact($request, $contact);
        $data = $this->validated($request, $contact);
        $this->rejectDuplicate($data, $contact);
        $fields = collect($data)->except(['sms_consent', 'email_consent', 'consent_evidence', 'group_ids'])->all();
        if (array_key_exists('phone', $fields)) {
            $fields['phone'] = $fields['phone'] ? PhoneNumber::normalize($fields['phone']) : null;
        }
        if (array_key_exists('email', $fields)) {
            $fields['email'] = ContactBook::normalizeEmail($fields['email']);
        }
        $phone = array_key_exists('phone', $fields) ? $fields['phone'] : $contact->phone;
        $email = array_key_exists('email', $fields) ? $fields['email'] : $contact->email;
        if (! $phone && ! $email) {
            throw ValidationException::withMessages(['phone' => 'A contact needs a phone number or an email address.']);
        }
        $contact->fill($fields);
        $changed = array_keys($contact->getDirty());
        $contact->save();
        if ($changed) {
            ContactActivity::log($contact, 'updated', 'Details changed: '.implode(', ', str_replace('_', ' ', $changed)));
        }
        $this->applyConsent($request, $contact, $data);
        $this->syncGroups($request, $contact, $data['group_ids'] ?? null);

        return response()->json($contact->fresh('groups'));
    }

    public function destroy(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeContact($request, $contact);
        $contact->delete();

        return response()->json(null, 204);
    }

    /** Consent is changed only here (or on the add/edit form), with evidence, and every change is recorded. */
    public function consent(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeContact($request, $contact);
        $data = $request->validate([
            'channel' => ['required', Rule::in(['sms', 'email'])],
            'action' => ['required', Rule::in(['grant', 'revoke'])],
            'evidence' => ['required_if:action,grant', 'nullable', 'string', 'max:500'],
        ]);
        $this->changeConsent($request, $contact, $data['channel'], $data['action'], $data['evidence'] ?? null);

        return response()->json($contact->fresh());
    }

    public function note(Request $request, Contact $contact): JsonResponse
    {
        $this->authorizeContact($request, $contact);
        $data = $request->validate(['text' => ['required', 'string', 'max:255']]);
        $activity = ContactActivity::log($contact, 'note', $data['text']);

        return response()->json($activity, 201);
    }

    /** CSV or Excel import. Each row needs a phone or an email. */
    public function import(Request $request): JsonResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:csv,txt,xlsx'],
            'category' => ['nullable', Rule::in(Contact::CATEGORIES)],
            'group_id' => ['nullable', 'integer', 'exists:sms_contact_groups,id'],
            'consent_channels' => ['nullable', 'array'],
            'consent_channels.*' => [Rule::in(['sms', 'email'])],
            'consent_basis' => ['required_with:consent_channels', 'nullable', 'string', 'max:500'],
            'dry_run' => ['sometimes', 'boolean'],
        ]);
        if (! empty($data['group_id'])) {
            abort_unless(SmsContactGroup::visibleTo($request->user())->whereKey($data['group_id'])->exists(), 422, 'Unknown group.');
        }

        $rows = ContactImport::read($request->file('file'), ['phone', 'email']);
        $report = ['rows' => count($rows), 'created' => 0, 'updated' => 0, 'duplicates_in_file' => 0, 'invalid' => 0,
            'consent_granted' => ['sms' => 0, 'email' => 0], 'errors' => []];
        $seen = [];
        $dry = (bool) ($data['dry_run'] ?? false);
        $channels = $data['consent_channels'] ?? [];
        $user = $request->user();

        DB::transaction(function () use ($rows, $data, $request, $user, $dry, $channels, &$report, &$seen) {
            foreach ($rows as $i => $row) {
                $line = $i + 2; // row 1 is the header
                $phone = PhoneNumber::normalize($row['phone'] ?? null);
                $email = ContactBook::normalizeEmail($row['email'] ?? null);
                if (! $phone && ! $email) {
                    $report['invalid']++;
                    if (count($report['errors']) < 200) {
                        $report['errors'][] = ['row' => $line, 'value' => ($row['phone'] ?? '') ?: ($row['email'] ?? ''),
                            'error' => 'Needs a valid Bangladesh mobile number or email address'];
                    }

                    continue;
                }
                $key = $phone ?: 'e:'.mb_strtolower($email);
                if (isset($seen[$key]) || ($email && isset($seen['e:'.mb_strtolower($email)]))) {
                    $report['duplicates_in_file']++;

                    continue;
                }
                $seen[$key] = true;
                if ($email) {
                    $seen['e:'.mb_strtolower($email)] = true;
                }
                if ($dry) {
                    $exists = ($phone && Contact::where('phone', $phone)->exists()) || ($email && Contact::withEmail($email)->exists());
                    $exists ? $report['updated']++ : $report['created']++;

                    continue;
                }
                $category = in_array($row['category'] ?? null, Contact::CATEGORIES, true) ? $row['category'] : ($data['category'] ?? null);
                $interest = in_array($row['interest'] ?? null, Contact::INTERESTS, true) ? $row['interest'] : null;
                $tags = array_values(array_filter(array_map('trim', preg_split('/[,;|]/', (string) ($row['tags'] ?? ''))), fn ($t) => $t !== ''));
                $birthday = ! empty($row['birthday']) && strtotime($row['birthday']) ? date('Y-m-d', strtotime($row['birthday'])) : null;
                [$contact, $result] = $this->book->upsertContact([
                    'phone' => $phone, 'email' => $email, 'name' => $row['name'] ?? null, 'category' => $category,
                    'location' => $row['location'] ?? null, 'interest' => $interest,
                    'budget_min' => is_numeric($row['budget_min'] ?? null) ? (int) $row['budget_min'] : null,
                    'budget_max' => is_numeric($row['budget_max'] ?? null) ? (int) $row['budget_max'] : null,
                    'tags' => array_slice(array_map(fn ($t) => mb_substr($t, 0, 40), $tags), 0, 20), 'birthday' => $birthday,
                    'notes' => $row['notes'] ?? null, 'branch_id' => $user->branch_id, 'owner_id' => $user->id, 'source_type' => 'import',
                ]);
                $report[$result]++;
                if (! empty($data['group_id'])) {
                    $contact->groups()->syncWithoutDetaching([$data['group_id']]);
                }
                // A declared basis grants consent only where no choice is recorded yet; a "no" is never overwritten.
                if (in_array('sms', $channels, true) && $contact->phone && $contact->consent_status === 'unknown') {
                    $this->book->grant($contact, 'import', $data['consent_basis'], $user, $request->ip());
                    $report['consent_granted']['sms']++;
                }
                if (in_array('email', $channels, true) && $contact->email && $contact->email_consent_status === 'unknown') {
                    $this->book->grantEmail($contact, 'import', $data['consent_basis'], $user, $request->ip());
                    $report['consent_granted']['email']++;
                }
            }
        });

        return response()->json($report + ['dry_run' => $dry]);
    }

    /** The filtered list as CSV (default) or Excel (?format=xlsx). */
    public function export(Request $request): Response
    {
        $format = $request->query('format') === 'xlsx' ? 'xlsx' : 'csv';
        $query = $this->filtered($request)->orderBy('id');
        $rows = function () use ($query) {
            foreach ($query->lazyById(1000) as $c) {
                yield [$c->id, $c->name, $c->phone, $c->email, $c->category, $c->location, $c->interest, $c->budget_min, $c->budget_max,
                    implode(', ', $c->tags ?? []), $c->birthday?->toDateString(), $c->consent_status, $c->opted_out_at,
                    $c->email_consent_status, $c->email_opted_out_at, $c->source_type, $c->created_at];
            }
        };
        $name = 'contacts-'.now()->format('Y-m-d').'.'.$format;

        if ($format === 'xlsx') {
            $path = XlsxWriter::write(self::EXPORT_COLUMNS, $rows(), 'Contacts');

            return response()->download($path, $name, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ])->deleteFileAfterSend();
        }

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fputcsv($out, self::EXPORT_COLUMNS);
            foreach ($rows() as $row) {
                fputcsv($out, array_map([SmsContactController::class, 'csvSafe'], $row));
            }
            fclose($out);
        }, $name, ['Content-Type' => 'text/csv']);
    }

    /**
     * Contacts that look like the same person: same email address, or same
     * name with the same location. Nothing is merged automatically.
     */
    public function duplicates(Request $request): JsonResponse
    {
        $base = fn () => Contact::visibleTo($request->user());

        $byEmail = $base()->whereNotNull('email')
            ->select(DB::raw('lower(email) as value'), DB::raw('count(*) as total'), DB::raw('array_agg(id order by id) as ids'))
            ->groupBy(DB::raw('lower(email)'))->havingRaw('count(*) > 1')->limit(100)->get();

        $byName = $base()->whereNotNull('name')->where('name', '!=', '')
            ->select(DB::raw("lower(trim(name)) || ' · ' || coalesce(lower(trim(location)), '') as value"), DB::raw('count(*) as total'),
                DB::raw('array_agg(id order by id) as ids'))
            ->groupBy(DB::raw("lower(trim(name)) || ' · ' || coalesce(lower(trim(location)), '')"))->havingRaw('count(*) > 1')->limit(100)->get();

        $groups = collect();
        foreach ([['email', $byEmail], ['name_and_location', $byName]] as [$reason, $rows]) {
            foreach ($rows as $r) {
                $ids = array_map('intval', explode(',', trim((string) $r->ids, '{}')));
                $groups->push(['reason' => $reason, 'value' => $r->value, 'total' => (int) $r->total,
                    'contacts' => Contact::whereIn('id', $ids)->orderBy('id')->get(['id', 'name', 'phone', 'email', 'location', 'created_at'])]);
            }
        }

        return response()->json($groups->values());
    }

    /** Tags in use, most used first, for the filter. */
    public function tags(Request $request): JsonResponse
    {
        $tags = Contact::visibleTo($request->user())->whereNotNull('tags')
            ->select(DB::raw('jsonb_array_elements_text(tags::jsonb) as tag'), DB::raw('count(*) as n'))
            ->groupBy('tag')->orderByDesc('n')->limit(200)->pluck('n', 'tag');

        return response()->json($tags);
    }

    private function filtered(Request $request): Builder
    {
        $q = Contact::visibleTo($request->user());
        if ($s = trim((string) $request->query('search'))) {
            $digits = preg_replace('/\D/', '', $s);
            $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\%', '\_'], $s).'%';
            $q->where(function ($w) use ($like, $digits, $s) {
                $w->where('name', 'ilike', $like)->orWhere('email', 'ilike', $like);
                if (strlen($digits) >= 4) {
                    $w->orWhere('phone', 'like', '%'.ltrim($digits, '0').'%');
                }
                if ($phone = PhoneNumber::normalize($s)) {
                    $w->orWhere('phone', $phone);
                }
            });
        }
        foreach (['category', 'interest', 'source_type'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        if (in_array($v = $request->query('sms_consent'), Contact::CONSENT, true)) {
            $q->where('consent_status', $v)->whereNotNull('phone');
        }
        if (in_array($v = $request->query('email_consent'), Contact::CONSENT, true)) {
            $q->where('email_consent_status', $v)->whereNotNull('email');
        }
        match ($request->query('reach')) {
            'phone' => $q->whereNotNull('phone'),
            'email' => $q->whereNotNull('email'),
            'both' => $q->whereNotNull('phone')->whereNotNull('email'),
            'phone_only' => $q->whereNotNull('phone')->whereNull('email'),
            'email_only' => $q->whereNull('phone')->whereNotNull('email'),
            default => null,
        };
        if ($loc = $request->query('location')) {
            $q->where('location', 'ilike', '%'.str_replace(['%', '_'], ['\%', '\_'], $loc).'%');
        }
        if ($tag = $request->query('tag')) {
            $q->whereRaw('tags::jsonb @> ?::jsonb', [json_encode([(string) $tag])]);
        }
        if ($g = $request->query('group_id')) {
            $q->whereHas('groups', fn ($w) => $w->where('sms_contact_groups.id', (int) $g));
        }
        if ($from = $request->query('added_from')) {
            $q->where('created_at', '>=', date('Y-m-d', strtotime($from) ?: time()));
        }
        if ($to = $request->query('added_to')) {
            $q->where('created_at', '<', date('Y-m-d', strtotime($to.' +1 day') ?: time()));
        }

        return $q;
    }

    private function validated(Request $request, ?Contact $contact = null): array
    {
        $data = $request->validate([
            'phone' => ['nullable', 'string', 'max:20', Rule::requiredIf(! $contact && ! $request->filled('email'))],
            'email' => ['nullable', 'email', 'max:190'],
            'name' => ['nullable', 'string', 'max:120'],
            'category' => ['nullable', Rule::in(Contact::CATEGORIES)],
            'location' => ['nullable', 'string', 'max:120'],
            'interest' => ['nullable', Rule::in(Contact::INTERESTS)],
            'budget_min' => ['nullable', 'integer', 'min:0'],
            'budget_max' => ['nullable', 'integer', 'min:0', 'gte:budget_min'],
            'birthday' => ['nullable', 'date', 'before:today'],
            'tags' => ['nullable', 'array', 'max:20'],
            'tags.*' => ['string', 'max:40'],
            'language' => ['nullable', Rule::in(['en', 'bn'])],
            'notes' => ['nullable', 'string', 'max:2000'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'owner_id' => ['nullable', 'integer', 'exists:users,id'],
            'group_ids' => ['nullable', 'array'],
            'group_ids.*' => ['integer', 'exists:sms_contact_groups,id'],
            'sms_consent' => ['nullable', Rule::in(['grant', 'revoke'])],
            'email_consent' => ['nullable', Rule::in(['grant', 'revoke'])],
            'consent_evidence' => ['nullable', 'string', 'max:500',
                Rule::requiredIf(fn () => $request->input('sms_consent') === 'grant' || $request->input('email_consent') === 'grant')],
        ], [
            'phone.required' => 'Enter a phone number or an email address.',
            'consent_evidence.required' => 'Say how the customer agreed (form, call, signed paper …).',
        ]);
        if (! empty($data['phone']) && ! PhoneNumber::normalize($data['phone'])) {
            throw ValidationException::withMessages(['phone' => 'Enter a valid Bangladesh mobile number, for example 01712-345678.']);
        }
        // Staff tied to one branch cannot move contacts to another branch.
        $user = $request->user();
        if (! $user->hasPermission('contacts.all-branches') && ! $user->hasPermission('sms.all-branches') && $user->branch_id) {
            $data['branch_id'] = $user->branch_id;
        }

        return $data;
    }

    /** One phone number and one email address belong to one contact. */
    private function rejectDuplicate(array $data, ?Contact $self = null): void
    {
        $errors = [];
        if (! empty($data['phone'])) {
            $other = Contact::where('phone', PhoneNumber::normalize($data['phone']))->when($self, fn ($q) => $q->whereKeyNot($self->id))->value('id');
            if ($other) {
                $errors['phone'] = "Contact #{$other} already has this number.";
            }
        }
        if (! empty($data['email'])) {
            $other = Contact::withEmail($data['email'])->when($self, fn ($q) => $q->whereKeyNot($self->id))->value('id');
            if ($other) {
                $errors['email'] = "Contact #{$other} already has this email address.";
            }
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }
    }

    private function applyConsent(Request $request, Contact $contact, array $data): void
    {
        foreach (['sms' => 'sms_consent', 'email' => 'email_consent'] as $channel => $field) {
            if (! empty($data[$field])) {
                $this->changeConsent($request, $contact, $channel, $data[$field], $data['consent_evidence'] ?? null);
            }
        }
    }

    private function changeConsent(Request $request, Contact $contact, string $channel, string $action, ?string $evidence): void
    {
        $by = $request->user();
        $ip = $request->ip();
        if ($channel === 'sms') {
            if (! $contact->phone) {
                throw ValidationException::withMessages(['channel' => 'This contact has no phone number.']);
            }
            $action === 'grant'
                ? $this->book->grant($contact, 'staff', $evidence, $by, $ip)
                : $this->book->revoke($contact, 'staff', $evidence ?: 'Revoked by staff', $by, $ip);

            return;
        }
        if (! $contact->email) {
            throw ValidationException::withMessages(['channel' => 'This contact has no email address.']);
        }
        $action === 'grant'
            ? $this->book->grantEmail($contact, 'staff', $evidence, $by, $ip)
            : $this->book->revokeEmail($contact, 'staff', $evidence ?: 'Revoked by staff', $by, $ip);
    }

    private function syncGroups(Request $request, Contact $contact, ?array $ids): void
    {
        if ($ids !== null) {
            $allowed = SmsContactGroup::visibleTo($request->user())->whereIn('id', $ids)->pluck('id');
            $contact->groups()->sync($allowed);
        }
    }

    private function authorizeContact(Request $request, Contact $contact): void
    {
        abort_unless(Contact::visibleTo($request->user())->whereKey($contact->id)->exists(), 404);
    }
}
