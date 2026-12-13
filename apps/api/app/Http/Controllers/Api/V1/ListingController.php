<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreListingRequest;
use App\Http\Requests\UpdateListingRequest;
use App\Http\Resources\ListingResource;
use App\Models\CarMake;
use App\Models\Listing;
use App\Models\Location;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ListingController extends Controller
{
    private const WITH = ['location', 'property', 'car.make', 'car.model', 'media'];

    /** Public search over published listings. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $f = $request->validate([
            'vertical' => ['nullable', Rule::in(Listing::VERTICALS)],
            'purpose' => ['nullable', Rule::in(Listing::PURPOSES)],
            'type' => ['nullable', 'string', 'max:20'],
            'location' => ['nullable', 'string', 'max:120'],
            'make' => ['nullable', 'string', 'max:60'],
            'condition' => ['nullable', 'string', 'max:20'],
            'bedrooms' => ['nullable', 'integer', 'min:0', 'max:20'],
            'q' => ['nullable', 'string', 'max:120'],
            'min_price' => ['nullable', 'integer', 'min:0'],
            'max_price' => ['nullable', 'integer', 'min:0'],
            'sort' => ['nullable', Rule::in(['newest', 'price_asc', 'price_desc'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        // Cars are sale-only, so a car search ignores any purpose filter.
        if (($f['vertical'] ?? null) === Listing::VERTICAL_CAR) {
            unset($f['purpose']);
        }

        $query = Listing::published()->with(self::WITH);

        foreach (['vertical', 'purpose'] as $col) {
            if (! empty($f[$col])) {
                $query->where($col, $f[$col]);
            }
        }
        if (! empty($f['type'])) {
            $query->whereHas('property', fn (Builder $q) => $q->where('type', $f['type']));
        }
        if (isset($f['bedrooms'])) {
            $query->whereHas('property', fn (Builder $q) => $q->where('bedrooms', '>=', $f['bedrooms']));
        }
        if (! empty($f['make'])) {
            $makeId = CarMake::where('slug', $f['make'])->value('id') ?? 0;
            $query->whereHas('car', fn (Builder $q) => $q->where('car_make_id', $makeId));
        }
        if (! empty($f['condition'])) {
            $query->whereHas('car', fn (Builder $q) => $q->where('condition', $f['condition']));
        }
        if (! empty($f['location'])) {
            $location = Location::where('slug', $f['location'])->first();
            $query->whereIn('location_id', $location ? $location->descendantIdsAndSelf() : [0]);
        }
        if (isset($f['min_price'])) {
            $query->where('price', '>=', $f['min_price']);
        }
        if (isset($f['max_price'])) {
            $query->where('price', '<=', $f['max_price']);
        }
        if (! empty($f['q'])) {
            // Simple case-insensitive match for the MVP; Meilisearch replaces this in week 4.
            $term = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $f['q']).'%';
            $query->where(fn (Builder $q) => $q->where('title', 'ilike', $term)
                ->orWhere('address', 'ilike', $term)
                ->orWhereHas('location', fn (Builder $l) => $l->where('name', 'ilike', $term)));
        }

        match ($f['sort'] ?? 'newest') {
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            default => $query->orderByDesc('published_at')->orderByDesc('id'),
        };

        return ListingResource::collection($query->paginate($f['per_page'] ?? 20)->withQueryString());
    }

    public function show(string $slug): ListingResource
    {
        $listing = Listing::published()->where('slug', $slug)->with(self::WITH)->firstOrFail();
        $listing->increment('views');

        return new ListingResource($listing);
    }

    /** The signed-in user's own listings, in every status. */
    public function mine(Request $request): AnonymousResourceCollection
    {
        $f = $request->validate(['status' => ['nullable', Rule::in([
            Listing::STATUS_PENDING, Listing::STATUS_PUBLISHED, Listing::STATUS_REJECTED, Listing::STATUS_SOLD,
        ])]]);

        $listings = $request->user()->listings()->with(self::WITH)
            ->when($f['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->latest()->paginate(20)->withQueryString();

        return ListingResource::collection($listings);
    }

    /** One of the signed-in user's own listings, in any status (for the edit page). */
    public function mineShow(Request $request, string $slug): ListingResource
    {
        return new ListingResource($request->user()->listings()->where('slug', $slug)->with(self::WITH)->firstOrFail());
    }

    /**
     * The owner edits a listing. A sold listing stays as it is; any other edit goes back
     * to moderation (pending), so a checked listing cannot be changed behind the moderators.
     */
    public function update(UpdateListingRequest $request, string $slug): ListingResource
    {
        $listing = $request->listing;
        abort_if($listing->status === Listing::STATUS_SOLD, 422, 'A sold listing can no longer be edited.');
        $data = $request->validated();

        DB::transaction(function () use ($listing, $data) {
            $listing->update([
                ...collect($data)->only(['purpose', 'title', 'description', 'price', 'price_negotiable', 'location_id', 'address', 'latitude', 'longitude'])->all(),
                'status' => Listing::STATUS_PENDING,
                'rejection_reason' => null,
            ]);

            if ($listing->vertical === Listing::VERTICAL_PROPERTY) {
                $listing->property()->updateOrCreate([], $data['property']);
            } else {
                $listing->car()->updateOrCreate([], $data['car']);
            }
        });

        return new ListingResource($listing->fresh(self::WITH));
    }

    /** The owner marks a live listing as sold (or rented): it leaves search but stays in their list. */
    public function markSold(Request $request, string $slug): ListingResource
    {
        $listing = $request->user()->listings()->where('slug', $slug)->firstOrFail();
        abort_unless($listing->status === Listing::STATUS_PUBLISHED, 422, 'Only a live listing can be marked as sold.');
        $listing->update(['status' => Listing::STATUS_SOLD]);

        return new ListingResource($listing->load(self::WITH));
    }

    /** The owner deletes a listing. It is soft-deleted, so the record stays for the admins. */
    public function destroy(Request $request, string $slug): JsonResponse
    {
        $request->user()->listings()->where('slug', $slug)->firstOrFail()->delete();

        return response()->json(['message' => 'Listing deleted.']);
    }

    /** New listings wait for moderation (status pending) before they appear in search. */
    public function store(StoreListingRequest $request): ListingResource
    {
        $data = $request->validated();

        $listing = DB::transaction(function () use ($data, $request) {
            $listing = Listing::create([
                ...collect($data)->only(['vertical', 'purpose', 'title', 'description', 'price', 'price_negotiable', 'location_id', 'address', 'latitude', 'longitude'])->all(),
                'user_id' => $request->user()->id,
                'slug' => Str::slug(Str::limit($data['title'], 80, '')).'-'.Str::lower(Str::random(6)),
                'status' => Listing::STATUS_PENDING,
            ]);

            if ($data['vertical'] === Listing::VERTICAL_PROPERTY) {
                $listing->property()->create($data['property']);
            } else {
                $listing->car()->create($data['car']);
            }

            return $listing;
        });

        return new ListingResource($listing->load(self::WITH));
    }
}
