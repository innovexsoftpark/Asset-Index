<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\HomeLoanRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Someone asks for a free home loan consultation. Sign-in is optional. */
class HomeLoanRequestController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'regex:/^(\+?880|0)1[3-9]\d{8}$/'],
            'email' => ['nullable', 'email', 'max:190'],
            'location_id' => ['nullable', 'exists:locations,id'],
            'employment' => ['required', Rule::in(HomeLoanRequest::EMPLOYMENT)],
            'property_type' => ['nullable', Rule::in(HomeLoanRequest::PROPERTY_TYPES)],
            'monthly_income' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'existing_emi' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'property_price' => ['nullable', 'integer', 'min:0', 'max:100000000000'],
            'loan_amount' => ['nullable', 'integer', 'min:0', 'max:100000000000'],
        ]);

        HomeLoanRequest::create([...$data, 'user_id' => $request->user('sanctum')?->id]);

        return response()->json(['message' => 'Thanks. Our home loan team will call you.'], 201);
    }
}
