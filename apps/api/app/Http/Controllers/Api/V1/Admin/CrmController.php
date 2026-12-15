<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\CrmActivity;
use App\Models\HomeLoanRequest;
use App\Models\Inquiry;
use App\Models\Lead;
use App\Models\Listing;
use App\Models\NewsletterSubscriber;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

/**
 * The admin sales dashboard: every lead in one place, by kind, with a status
 * pipeline and a follow-up date. Only users with the admin role get in.
 */
class CrmController extends Controller
{
    /** kind in the URL => model holding that kind of lead. */
    private const KINDS = [
        'leads' => Lead::class,
        'inquiries' => Inquiry::class,
        'home-loans' => HomeLoanRequest::class,
    ];

    public function summary(Request $request): JsonResponse
    {
        $this->authorizeCrm($request, 'crm.view');
        $weekAgo = now()->subDays(7);

        $kinds = [];
        $due = 0;
        foreach (self::KINDS as $kind => $model) {
            $byStatus = $model::query()->selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status');
            $kinds[$kind] = [
                'total' => (int) $byStatus->sum(),
                'new_this_week' => $model::where('created_at', '>=', $weekAgo)->count(),
                'by_status' => array_map(fn ($s) => (int) ($byStatus[$s] ?? 0), array_combine(Lead::STATUSES, Lead::STATUSES)),
            ];
            $due += $this->due($model::query())->count();
        }

        return response()->json([
            'kinds' => $kinds,
            'follow_ups_due' => $due,
            'visit_requests_upcoming' => Inquiry::where('preferred_visit_at', '>=', now())->count(),
            'listings' => Listing::query()->selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status'),
            'newsletter_subscribers' => NewsletterSubscriber::whereNull('unsubscribed_at')->count(),
        ]);
    }

    public function index(Request $request, string $kind): JsonResponse
    {
        $this->authorizeCrm($request, 'crm.view');
        $model = self::KINDS[$kind] ?? abort(404);
        $filters = $request->validate([
            'status' => ['nullable', Rule::in(Lead::STATUSES)],
            'due' => ['nullable', 'boolean'],
        ]);

        $query = $model::query()->latest();
        if ($kind === 'inquiries') {
            $query->with('listing:id,slug,title');
        }
        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['due'])) {
            $this->due($query);
        }

        return response()->json($query->paginate(25));
    }

    public function update(Request $request, string $kind, int $id): JsonResponse
    {
        $this->authorizeCrm($request, 'crm.manage');
        $model = self::KINDS[$kind] ?? abort(404);
        $record = $model::findOrFail($id);

        $data = $request->validate([
            'status' => ['sometimes', Rule::in(Lead::STATUSES)],
            'notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'follow_up_at' => ['sometimes', 'nullable', 'date'],
            'deal_value' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:100000000000'],
            'assigned_to' => ['sometimes', 'nullable', Rule::in(User::withPermission('crm.manage')->pluck('id')->all())],
        ]);

        $before = $record->only(['status', 'assigned_to']);
        $record->update($data);

        // Stage moves and hand-overs go into the lead's history automatically.
        if (isset($data['status']) && $data['status'] !== $before['status']) {
            $this->log($request, $kind, $id, 'stage', "{$before['status']} → {$data['status']}");
        }
        if (array_key_exists('assigned_to', $data) && $data['assigned_to'] !== $before['assigned_to']) {
            $name = $data['assigned_to'] ? User::find($data['assigned_to'])?->name : null;
            $this->log($request, $kind, $id, 'assign', $name ? "Assigned to {$name}" : 'Unassigned');
        }

        return response()->json($record->fresh());
    }

    /**
     * Every lead of every kind as one board: open leads, plus won and lost ones
     * from the last 90 days. Each card carries a rule-based score with reasons.
     */
    public function pipeline(Request $request): JsonResponse
    {
        $this->authorizeCrm($request, 'crm.view');
        $since = now()->subDays(90);

        $lastActivity = CrmActivity::query()
            ->selectRaw('subject_kind, subject_id, max(created_at) as last_at, count(*) as n')
            ->groupBy('subject_kind', 'subject_id')
            ->get()
            ->keyBy(fn ($a) => "{$a->subject_kind}:{$a->subject_id}");

        $cards = collect();
        foreach (self::KINDS as $kind => $model) {
            $query = $model::query()
                ->where(fn ($q) => $q->whereNotIn('status', ['won', 'lost'])->orWhere('updated_at', '>=', $since))
                ->latest()
                ->limit(500);
            if ($kind === 'inquiries') {
                $query->with('listing:id,slug,title,price');
            }
            foreach ($query->get() as $r) {
                $cards->push($this->card($kind, $r, $lastActivity->get("{$kind}:{$r->id}")));
            }
        }

        $stages = [];
        foreach (Lead::STATUSES as $s) {
            $in = $cards->where('stage', $s);
            $stages[] = ['key' => $s, 'count' => $in->count(), 'value' => (int) $in->sum('value')];
        }

        return response()->json([
            'stages' => $stages,
            'cards' => $cards->sortByDesc('score')->values(),
            'team' => User::withPermission('crm.manage')->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function activities(Request $request, string $kind, int $id): JsonResponse
    {
        $this->authorizeCrm($request, 'crm.view');
        (self::KINDS[$kind] ?? abort(404))::findOrFail($id);

        return response()->json(
            CrmActivity::with('user:id,name')
                ->where(['subject_kind' => $kind, 'subject_id' => $id])
                ->latest()->latest('id')->limit(200)->get()
        );
    }

    public function storeActivity(Request $request, string $kind, int $id): JsonResponse
    {
        $this->authorizeCrm($request, 'crm.manage');
        (self::KINDS[$kind] ?? abort(404))::findOrFail($id);
        $data = $request->validate([
            'type' => ['required', Rule::in(CrmActivity::MANUAL_TYPES)],
            'body' => ['required', 'string', 'max:5000'],
        ]);

        return response()->json($this->log($request, $kind, $id, $data['type'], $data['body'])->load('user:id,name'), 201);
    }

    private function log(Request $request, string $kind, int $id, string $type, ?string $body): CrmActivity
    {
        return CrmActivity::create([
            'subject_kind' => $kind, 'subject_id' => $id,
            'user_id' => $request->user()->id, 'type' => $type, 'body' => $body,
        ]);
    }

    /** One board card, with a transparent score built only from stored facts. */
    private function card(string $kind, Model $r, ?CrmActivity $act): array
    {
        $score = 0;
        $why = [];
        $add = function (int $pts, string $reason) use (&$score, &$why) {
            $score += $pts;
            $why[] = ($pts > 0 ? '+' : '').$pts.' '.$reason;
        };

        if ($r->email) {
            $add(10, 'gave an email');
        }
        if (mb_strlen((string) ($r->message ?? '')) >= 30) {
            $add(10, 'wrote a detailed message');
        }
        if ($kind === 'inquiries' && $r->preferred_visit_at) {
            $add(25, 'asked for a visit');
        }
        if ($kind === 'home-loans' && $r->loan_amount) {
            $add(20, 'named a loan amount');
        }
        if ($kind === 'leads' && $r->source === 'advertise') {
            $add(15, 'wants to advertise');
        }
        if ($r->deal_value) {
            $add(10, 'deal value set');
        }
        $age = $r->created_at->diffInHours(now());
        if ($age <= 48) {
            $add(15, 'came in the last 48 hours');
        } elseif ($age <= 168) {
            $add(5, 'came this week');
        }
        if ($act && Carbon::parse($act->last_at)->diffInDays(now()) <= 7) {
            $add(10, 'activity in the last 7 days');
        }
        $overdue = $r->follow_up_at && ! in_array($r->status, ['won', 'lost'], true) && $r->follow_up_at->lte(now());
        if ($overdue) {
            $add(-10, 'follow-up overdue');
        }

        $value = $r->deal_value
            ?? ($kind === 'home-loans' ? $r->loan_amount : null)
            ?? ($kind === 'inquiries' ? $r->listing?->price : null);

        return [
            'kind' => $kind,
            'id' => $r->id,
            'name' => $r->name,
            'phone' => $r->phone,
            'email' => $r->email,
            'message' => $r->message ?? null,
            'source' => match ($kind) {
                'leads' => $r->source === 'advertise' ? 'Advertise form' : 'Contact form',
                'inquiries' => $r->preferred_visit_at ? 'Visit request' : 'Listing message',
                'home-loans' => 'Home loan form',
            },
            'listing' => $kind === 'inquiries' && $r->listing ? $r->listing->only(['slug', 'title']) : null,
            'preferred_visit_at' => $r->preferred_visit_at ?? null,
            'stage' => $r->status,
            'value' => $value ? (int) $value : null,
            'deal_value' => $r->deal_value,
            'assigned_to' => $r->assigned_to,
            'follow_up_at' => $r->follow_up_at,
            'overdue' => $overdue,
            'notes' => $r->notes,
            'created_at' => $r->created_at,
            'last_activity_at' => $act?->last_at,
            'activity_count' => (int) ($act?->n ?? 0),
            'score' => max(0, min(100, $score)),
            'score_reasons' => $why,
        ];
    }

    /** Open leads whose follow-up date has come. */
    private function due(Builder $query): Builder
    {
        return $query->whereNotIn('status', ['won', 'lost'])
            ->whereNotNull('follow_up_at')
            ->where('follow_up_at', '<=', now()->endOfDay());
    }

    /** Admins, and staff whose roles grant $key (crm.view to read, crm.manage to change). */
    private function authorizeCrm(Request $request, string $key): void
    {
        abort_unless($request->user()?->hasPermission($key), 403, 'You do not have access to the CRM.');
    }
}
