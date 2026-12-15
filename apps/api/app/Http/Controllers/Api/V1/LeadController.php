<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use App\Sms\Automations;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** The contact form and the advertise form. Both land in the CRM as new leads. */
class LeadController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'source' => ['required', Rule::in(Lead::SOURCES)],
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'regex:/^(\+?880|0)1[3-9]\d{8}$/'],
            'email' => ['nullable', 'email', 'max:190'],
            'role' => ['nullable', Rule::in(Lead::ROLES)],
            'volume' => ['nullable', Rule::in(['1', '2-10', '11-50', '50+'])],
            'message' => ['nullable', 'string', 'max:2000'],
            'sms_consent' => ['sometimes', 'boolean'],
        ]);

        $consent = (bool) ($data['sms_consent'] ?? false);
        unset($data['sms_consent']);
        $lead = Lead::create($data);
        app(Automations::class)->fire('lead.created', $lead, [
            'phone' => $lead->phone, 'name' => $lead->name, 'email' => $lead->email, 'consent' => $consent, 'ip' => $request->ip(),
            'contact_fields' => ['category' => match ($lead->role) {
                'owner' => 'property_owner', 'agent' => 'agent', 'dealer' => 'car_dealer', default => null,
            }],
        ]);

        return response()->json(['message' => 'Thanks. Our team will call you.'], 201);
    }
}
