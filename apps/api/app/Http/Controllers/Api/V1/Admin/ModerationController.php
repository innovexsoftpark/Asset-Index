<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ListingResource;
use App\Models\Listing;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** Admins check new and edited listings before they go live, and review reports. */
class ModerationController extends Controller
{
    public function listings(Request $request): AnonymousResourceCollection
    {
        $this->authorizeAdmin($request);
        $f = $request->validate([
            'status' => ['nullable', Rule::in([Listing::STATUS_PENDING, Listing::STATUS_PUBLISHED, Listing::STATUS_REJECTED, Listing::STATUS_SOLD])],
            'q' => ['nullable', 'string', 'max:120'],
        ]);

        $listings = Listing::query()
            ->with(['location', 'property', 'car.make', 'car.model', 'media', 'user:id,name,email,phone'])
            ->withCount(['reports' => fn ($q) => $q->where('status', 'open')])
            ->where('status', $f['status'] ?? Listing::STATUS_PENDING)
            ->when($f['q'] ?? null, fn ($q, $term) => $q->where('title', 'ilike', '%'.str_replace(['%', '_'], ['\\%', '\\_'], $term).'%'))
            // Oldest first, so the queue is worked in the order people posted.
            ->orderBy('updated_at')
            ->paginate(20)
            ->withQueryString();

        return ListingResource::collection($listings)->additional([
            'counts' => Listing::query()->selectRaw('status, count(*) as n')->groupBy('status')->pluck('n', 'status'),
        ]);
    }

    public function approve(Request $request, int $id): ListingResource
    {
        $this->authorizeAdmin($request);
        $listing = Listing::findOrFail($id);
        abort_unless(in_array($listing->status, [Listing::STATUS_PENDING, Listing::STATUS_REJECTED], true), 422, 'Only a pending or rejected listing can be approved.');

        DB::transaction(function () use ($listing, $request) {
            $listing->update([
                'status' => Listing::STATUS_PUBLISHED,
                'rejection_reason' => null,
                'published_at' => $listing->published_at ?? now(),
            ]);
            $listing->moderationLogs()->create(['moderator_id' => $request->user()->id, 'action' => 'approved']);
        });

        return new ListingResource($listing->load(['location', 'property', 'car.make', 'car.model', 'media']));
    }

    /** Rejects a listing with a reason the owner sees, or takes a live one down. */
    public function reject(Request $request, int $id): ListingResource
    {
        $this->authorizeAdmin($request);
        $listing = Listing::findOrFail($id);
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:500']]);
        abort_unless(in_array($listing->status, [Listing::STATUS_PENDING, Listing::STATUS_PUBLISHED], true), 422, 'Only a pending or live listing can be rejected.');

        DB::transaction(function () use ($listing, $request, $data) {
            $listing->update(['status' => Listing::STATUS_REJECTED, 'rejection_reason' => $data['reason']]);
            $listing->moderationLogs()->create(['moderator_id' => $request->user()->id, 'action' => 'rejected', 'reason' => $data['reason']]);
        });

        return new ListingResource($listing->load(['location', 'property', 'car.make', 'car.model', 'media']));
    }

    public function reports(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);
        $f = $request->validate(['status' => ['nullable', Rule::in(Report::STATUSES)]]);

        $reports = Report::query()
            ->with(['listing:id,slug,title,status,deleted_at', 'user:id,name,email'])
            ->where('status', $f['status'] ?? 'open')
            ->latest()
            ->paginate(20)
            ->withQueryString();

        return response()->json($reports);
    }

    public function updateReport(Request $request, int $id): JsonResponse
    {
        $this->authorizeAdmin($request);
        $data = $request->validate(['status' => ['required', Rule::in(Report::STATUSES)]]);
        $report = Report::findOrFail($id);
        $report->update($data);

        return response()->json(['data' => $report]);
    }
}
