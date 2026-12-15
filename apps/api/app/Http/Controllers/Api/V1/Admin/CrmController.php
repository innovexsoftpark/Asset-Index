<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\HomeLoanRequest;
use App\Models\Inquiry;
use App\Models\Lead;
use App\Models\Listing;
use App\Models\NewsletterSubscriber;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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
        $this->authorizeAdmin($request);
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
        $this->authorizeAdmin($request);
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
        $this->authorizeAdmin($request);
        $model = self::KINDS[$kind] ?? abort(404);
        $record = $model::findOrFail($id);

        $record->update($request->validate([
            'status' => ['sometimes', Rule::in(Lead::STATUSES)],
            'notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'follow_up_at' => ['sometimes', 'nullable', 'date'],
        ]));

        return response()->json($record->fresh());
    }

    /** Open leads whose follow-up date has come. */
    private function due(Builder $query): Builder
    {
        return $query->whereNotIn('status', ['won', 'lost'])
            ->whereNotNull('follow_up_at')
            ->where('follow_up_at', '<=', now()->endOfDay());
    }

    private function authorizeAdmin(Request $request): void
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Only admins can open the CRM.');
    }
}
