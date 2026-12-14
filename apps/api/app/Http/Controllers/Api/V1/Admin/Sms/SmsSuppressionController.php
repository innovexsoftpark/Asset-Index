<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsSuppression;
use App\Sms\ContactBook;
use App\Sms\PhoneNumber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Numbers that must never get SMS from us: opt-outs, complaints, wrong numbers. */
class SmsSuppressionController extends Controller
{
    public function __construct(private ContactBook $book) {}

    public function index(Request $request): JsonResponse
    {
        $q = SmsSuppression::query()->orderByDesc('id');
        if ($s = preg_replace('/\D/', '', (string) $request->query('search'))) {
            $q->where('phone', 'like', "%{$s}%");
        }

        return response()->json($q->paginate(50));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:20'],
            'reason' => ['required', Rule::in(['opt_out', 'complaint', 'wrong_number', 'do_not_contact'])],
            'note' => ['nullable', 'string', 'max:500'],
        ]);
        $phone = PhoneNumber::normalize($data['phone']);
        if (! $phone) {
            throw ValidationException::withMessages(['phone' => 'Enter a valid Bangladesh mobile number.']);
        }
        if ($data['reason'] === 'opt_out') {
            $this->book->revoke($phone, 'staff', $data['note'] ?? 'Customer asked to stop', $request->user(), $request->ip());
        } else {
            SmsSuppression::updateOrCreate(['phone' => $phone], ['reason' => $data['reason'], 'note' => $data['note'] ?? null, 'created_by' => $request->user()->id]);
        }

        return response()->json(SmsSuppression::where('phone', $phone)->first(), 201);
    }

    /** Taking a number off the list does not give consent back; that needs new evidence on the contact. */
    public function destroy(SmsSuppression $suppression): JsonResponse
    {
        $suppression->delete();
        SmsContact::where('phone', $suppression->phone)->update(['opted_out_at' => null]);

        return response()->json(null, 204);
    }
}
