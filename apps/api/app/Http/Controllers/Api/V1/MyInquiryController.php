<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Messages and visit requests that buyers sent about the signed-in seller's listings. */
class MyInquiryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $inquiries = Inquiry::query()
            ->whereHas('listing', fn ($q) => $q->withTrashed()->where('user_id', $request->user()->id))
            ->with(['listing' => fn ($q) => $q->withTrashed()->select('id', 'slug', 'title')])
            ->latest()
            ->paginate(20);

        $inquiries->getCollection()->transform(fn (Inquiry $i) => [
            'id' => $i->id,
            'name' => $i->name,
            'phone' => $i->phone,
            'email' => $i->email,
            'message' => $i->message,
            'preferred_visit_at' => $i->preferred_visit_at?->toIso8601String(),
            'created_at' => $i->created_at?->toIso8601String(),
            'listing' => $i->listing ? ['slug' => $i->listing->slug, 'title' => $i->listing->title] : null,
        ]);

        return response()->json($inquiries);
    }
}
