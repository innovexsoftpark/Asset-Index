<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsTemplate;
use App\Sms\SegmentCounter;
use App\Sms\TemplateRenderer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/** Reusable SMS texts. A changed template goes back to draft until it is approved again. */
class SmsTemplateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = SmsTemplate::query()->orderBy('category')->orderBy('name');
        if ($c = $request->query('category')) {
            $q->where('category', $c);
        }
        if ($s = $request->query('status')) {
            $q->where('status', $s);
        }

        return response()->json([
            'templates' => $q->get(),
            'categories' => SmsTemplate::CATEGORIES,
            'placeholders' => TemplateRenderer::PLACEHOLDERS,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $template = SmsTemplate::create($this->validated($request) + ['status' => 'draft', 'created_by' => $request->user()->id]);

        return response()->json($template, 201);
    }

    public function update(Request $request, SmsTemplate $template): JsonResponse
    {
        $data = $this->validated($request, true);
        $template->fill($data);
        if ($template->isDirty(['body', 'type'])) {
            $template->fill(['status' => 'draft', 'approved_by' => null, 'approved_at' => null]);
        }
        $template->save();

        return response()->json($template);
    }

    public function destroy(SmsTemplate $template): JsonResponse
    {
        $template->delete();

        return response()->json(null, 204);
    }

    public function approve(Request $request, SmsTemplate $template): JsonResponse
    {
        $template->update(['status' => 'approved', 'approved_by' => $request->user()->id, 'approved_at' => now()]);

        return response()->json($template);
    }

    /** Character count, segments and the text as one sample customer would get it. */
    public function preview(Request $request): JsonResponse
    {
        $data = $request->validate([
            'body' => ['required', 'string', 'max:1600'],
            'contact_id' => ['nullable', 'integer'],
            'listing_id' => ['nullable', 'integer', 'exists:listings,id'],
        ]);
        $contact = isset($data['contact_id']) ? SmsContact::visibleTo($request->user())->find($data['contact_id']) : null;
        $contact ??= new SmsContact(['name' => 'Rahim Uddin', 'phone' => '+8801712345678']);
        $listing = isset($data['listing_id']) ? Listing::find($data['listing_id']) : null;
        $text = TemplateRenderer::render($data['body'], $contact, $listing);

        return response()->json([
            'text' => $text,
            'raw' => SegmentCounter::count($data['body']),
            'rendered' => SegmentCounter::count($text),
            'unknown_placeholders' => TemplateRenderer::unknown($data['body']),
            'needs_listing' => ! $listing && (bool) preg_match('/\{(property_id|property_location|property_price|car_model|agent_name)\}/', $data['body']),
        ]);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        $data = $request->validate([
            'name' => [$req, 'string', 'max:120'],
            'category' => [$req, Rule::in(SmsTemplate::CATEGORIES)],
            'type' => [$req, Rule::in(['transactional', 'promotional'])],
            'body' => [$req, 'string', 'max:1600'],
        ]);
        if (isset($data['body']) && $unknown = TemplateRenderer::unknown($data['body'])) {
            throw ValidationException::withMessages(['body' => 'Unknown placeholder: {'.implode('}, {', $unknown).'}']);
        }

        return $data;
    }
}
