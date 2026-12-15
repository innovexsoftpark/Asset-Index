<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Anyone may report a listing that looks wrong; admins review the reports. */
class ReportController extends Controller
{
    public function store(Request $request, string $slug): JsonResponse
    {
        $listing = Listing::published()->where('slug', $slug)->firstOrFail();
        $data = $request->validate([
            'reason' => ['required', Rule::in(Report::REASONS)],
            'details' => ['nullable', 'string', 'max:1000', 'required_if:reason,other'],
        ]);

        $listing->reports()->create([...$data, 'user_id' => auth('sanctum')->id()]);

        return response()->json(['message' => 'Thank you. Our team will check this listing.'], 201);
    }
}
