<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Models\Sms\SmsContact;
use App\Sms\ContactBook;
use App\Sms\PhoneNumber;
use App\Sms\SmsSender;
use App\Sms\TemplateRenderer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * One SMS to one customer, for sales follow-up. It is always
 * transactional (a reply about the customer's own enquiry), so it may not
 * be used for offers; offers go through campaigns and consent.
 */
class SmsDirectController extends Controller
{
    public function __invoke(Request $request, SmsSender $sender, ContactBook $book): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:20'],
            'body' => ['required', 'string', 'max:640'],
            'name' => ['nullable', 'string', 'max:120'],
        ]);
        $phone = PhoneNumber::normalize($data['phone']);
        if (! $phone) {
            throw ValidationException::withMessages(['phone' => 'Enter a valid Bangladesh mobile number.']);
        }
        $user = $request->user();
        $contact = SmsContact::where('phone', $phone)->first();
        if ($contact && ! SmsContact::visibleTo($user)->whereKey($contact->id)->exists()) {
            throw ValidationException::withMessages(['phone' => 'This customer belongs to another branch.']);
        }
        if (! $contact) {
            [$contact] = $book->upsert(['phone' => $phone, 'name' => $data['name'] ?? null, 'branch_id' => $user->branch_id,
                'owner_id' => $user->id, 'source_type' => 'direct']);
        }
        $text = TemplateRenderer::render($data['body'], $contact, null, ['agent_name' => $user->name]);
        $message = $sender->queue($phone, $text, 'transactional', [
            'contact' => $contact, 'created_by' => $user->id, 'branch_id' => $user->branch_id ?? $contact->branch_id,
        ]);

        return response()->json($message, 201);
    }
}
