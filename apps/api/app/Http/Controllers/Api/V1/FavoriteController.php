<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ListingResource;
use App\Models\Listing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/** The heart button: a signed-in user saves listings to come back to. */
class FavoriteController extends Controller
{
    /** Saved listings that are still live, newest saved first. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $listings = $request->user()->favorites()->published()
            ->with(['location', 'property', 'car.make', 'car.model', 'media'])
            ->orderByPivot('created_at', 'desc')
            ->paginate(20);

        return ListingResource::collection($listings);
    }

    /** Only the slugs, so a page can show which hearts are filled without loading listings. */
    public function slugs(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user()->favorites()->pluck('slug')]);
    }

    public function store(Request $request, string $slug): JsonResponse
    {
        $listing = Listing::published()->where('slug', $slug)->firstOrFail();
        $request->user()->favorites()->syncWithoutDetaching([$listing->id]);

        return response()->json(['saved' => true], 201);
    }

    public function destroy(Request $request, string $slug): JsonResponse
    {
        $listing = Listing::withTrashed()->where('slug', $slug)->firstOrFail();
        $request->user()->favorites()->detach($listing->id);

        return response()->json(['saved' => false]);
    }
}
