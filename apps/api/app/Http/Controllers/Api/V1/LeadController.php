<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Lead;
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
        ]);

        Lead::create($data);

        return response()->json(['message' => 'Thanks. Our team will call you.'], 201);
    }
}
