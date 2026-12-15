<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Sms\Automations;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * A buyer contacts the seller about a listing, optionally asking to visit at
 * a preferred date and time. Sign-in is optional.
 */
class InquiryController extends Controller
{
    public function store(Request $request, string $slug): JsonResponse
    {
        $listing = Listing::published()->where('slug', $slug)->firstOrFail();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'regex:/^(\+?880|0)1[3-9]\d{8}$/'],
            'email' => ['nullable', 'email', 'max:190'],
            'message' => ['required', 'string', 'max:2000'],
            'preferred_visit_at' => ['nullable', 'date', 'after:now', 'before:+90 days'],
            'sms_consent' => ['sometimes', 'boolean'],
        ]);

        $consent = (bool) ($data['sms_consent'] ?? false);
        unset($data['sms_consent']);
        $inquiry = $listing->inquiries()->create([...$data, 'user_id' => $request->user('sanctum')?->id]);
        $listing->loadMissing('property', 'location');
        app(Automations::class)->fire('inquiry.created', $inquiry, [
            'phone' => $inquiry->phone, 'name' => $inquiry->name, 'email' => $inquiry->email, 'consent' => $consent,
            'ip' => $request->ip(), 'listing' => $listing,
            'contact_fields' => [
                'category' => $listing->vertical === Listing::VERTICAL_CAR ? 'car_buyer' : 'property_buyer',
                'interest' => $listing->vertical === Listing::VERTICAL_CAR ? 'car' : $listing->property?->type,
                'location' => $listing->location?->name,
            ],
        ]);

        $text = isset($data['preferred_visit_at'])
            ? 'Your visit request was sent. We will call you to confirm the time.'
            : 'Your message was sent to the seller.';

        return response()->json(['message' => $text], 201);
    }
}
