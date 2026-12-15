<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\ListingMedia;
use App\Support\PhotoProcessor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Photos of a listing. Only the listing's owner may add, remove or reorder them. */
class ListingMediaController extends Controller
{
    public function store(Request $request, string $slug): JsonResponse
    {
        $listing = $this->ownListing($request, $slug);
        $request->validate([
            'photos' => ['required', 'array', 'min:1', 'max:10'],
            'photos.*' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:8192', 'dimensions:min_width=300,min_height=200'],
        ]);

        $existing = $listing->media()->reorder()->count();
        if ($existing + count($request->file('photos')) > ListingMedia::MAX_PER_LISTING) {
            throw ValidationException::withMessages([
                'photos' => 'A listing can have at most '.ListingMedia::MAX_PER_LISTING.' photos.',
            ]);
        }

        $disk = Storage::disk(ListingMedia::disk());
        $position = (int) $listing->media()->reorder()->max('position');
        foreach ($request->file('photos') as $file) {
            $path = "listings/{$listing->id}/".Str::uuid().'.jpg';
            $disk->put($path, PhotoProcessor::toJpeg($file), 'public');
            $listing->media()->create([
                'path' => $path,
                'position' => ++$position,
                'is_cover' => $existing === 0 && $position === 1,
            ]);
            $existing++;
        }

        return response()->json(['data' => $this->present($listing)], 201);
    }

    /** Sets the cover photo and, optionally, the order: PATCH with cover_id and/or order (ids). */
    public function update(Request $request, string $slug): JsonResponse
    {
        $listing = $this->ownListing($request, $slug);
        $ids = $listing->media()->pluck('id')->all();
        $data = $request->validate([
            'cover_id' => ['nullable', 'integer', Rule::in($ids)],
            'order' => ['nullable', 'array', 'size:'.count($ids)],
            'order.*' => ['integer', 'distinct', Rule::in($ids)],
        ]);

        DB::transaction(function () use ($listing, $data) {
            if (! empty($data['order'])) {
                foreach ($data['order'] as $i => $id) {
                    $listing->media()->whereKey($id)->update(['position' => $i + 1]);
                }
            }
            if (! empty($data['cover_id'])) {
                $listing->media()->update(['is_cover' => false]);
                $listing->media()->whereKey($data['cover_id'])->update(['is_cover' => true]);
            }
        });

        return response()->json(['data' => $this->present($listing)]);
    }

    public function destroy(Request $request, string $slug, int $mediaId): JsonResponse
    {
        $listing = $this->ownListing($request, $slug);
        $media = $listing->media()->findOrFail($mediaId);

        Storage::disk(ListingMedia::disk())->delete($media->path);
        $media->delete();

        // Keep a cover while the listing still has photos.
        if ($media->is_cover && ($next = $listing->media()->first())) {
            $next->update(['is_cover' => true]);
        }

        return response()->json(['data' => $this->present($listing)]);
    }

    private function ownListing(Request $request, string $slug): Listing
    {
        return $request->user()->listings()->where('slug', $slug)->firstOrFail();
    }

    private function present(Listing $listing): array
    {
        return $listing->media()->get()->map(fn (ListingMedia $m) => [
            'id' => $m->id,
            'url' => $m->url(),
            'is_cover' => $m->is_cover,
            'position' => $m->position,
        ])->all();
    }
}
