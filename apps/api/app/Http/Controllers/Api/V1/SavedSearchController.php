<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\SavedSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Searches a user keeps to run again later. Email alerts for new matches come in a later release. */
class SavedSearchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user()->savedSearches()->latest()->get(['id', 'name', 'filters', 'created_at'])]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'filters' => ['required', 'array'],
            'filters.vertical' => ['nullable', Rule::in(Listing::VERTICALS)],
            'filters.purpose' => ['nullable', Rule::in(Listing::PURPOSES)],
            'filters.min_price' => ['nullable', 'integer', 'min:0'],
            'filters.max_price' => ['nullable', 'integer', 'min:0'],
            'filters.bedrooms' => ['nullable', 'integer', 'min:0', 'max:20'],
            'filters.type' => ['nullable', 'string', 'max:20'],
            'filters.location' => ['nullable', 'string', 'max:120'],
            'filters.make' => ['nullable', 'string', 'max:60'],
            'filters.condition' => ['nullable', 'string', 'max:20'],
            'filters.q' => ['nullable', 'string', 'max:120'],
            'filters.sort' => ['nullable', Rule::in(['newest', 'price_asc', 'price_desc'])],
        ]);

        if ($request->user()->savedSearches()->count() >= SavedSearch::MAX_PER_USER) {
            throw ValidationException::withMessages(['name' => 'You can keep up to '.SavedSearch::MAX_PER_USER.' saved searches. Delete one first.']);
        }

        // Keep only the filters search understands, and drop empty ones.
        $filters = collect($request->input('filters'))->only(SavedSearch::FILTERS)->reject(fn ($v) => $v === null || $v === '')->all();

        $saved = $request->user()->savedSearches()->create(['name' => $data['name'], 'filters' => $filters]);

        return response()->json(['data' => $saved->only(['id', 'name', 'filters', 'created_at'])], 201);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $request->user()->savedSearches()->findOrFail($id)->delete();

        return response()->json(['message' => 'Saved search deleted.']);
    }
}
