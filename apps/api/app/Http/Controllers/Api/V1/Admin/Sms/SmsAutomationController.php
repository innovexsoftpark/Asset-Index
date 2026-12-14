<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Models\Sms\SmsAutomation;
use App\Models\Sms\SmsTemplate;
use App\Sms\TemplateRenderer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/** Automatic SMS: switch on/off, text, template and delay. */
class SmsAutomationController extends Controller
{
    /** Extra placeholders only these triggers can fill. */
    private const EXTRA = [
        'visit.reminder' => ['visit_time'],
        'follow_up.reminder' => ['follow_up_time'],
        'listing.status_changed' => ['listing_status'],
    ];

    public function index(): JsonResponse
    {
        $automations = SmsAutomation::with('template:id,name,status')
            ->withCount(['logs as sent_count' => fn ($q) => $q->where('result', 'queued'), 'logs as skipped_count' => fn ($q) => $q->where('result', 'skipped')])
            ->orderBy('id')->get()
            ->map(fn ($a) => $a->setAttribute('extra_placeholders', self::EXTRA[$a->trigger] ?? []));

        return response()->json($automations);
    }

    public function update(Request $request, SmsAutomation $automation): JsonResponse
    {
        $data = $request->validate([
            'enabled' => ['sometimes', 'boolean'],
            'body' => ['nullable', 'string', 'max:640'],
            'template_id' => ['nullable', 'integer', 'exists:sms_templates,id'],
            'delay_minutes' => ['sometimes', 'integer', 'min:0', 'max:10080'],
            'config.max_per_listing' => ['sometimes', 'integer', 'min:1', 'max:5000'],
        ]);
        if (! empty($data['template_id']) && SmsTemplate::whereKey($data['template_id'])->value('status') !== 'approved') {
            throw ValidationException::withMessages(['template_id' => 'Only an approved template can be used.']);
        }
        if (isset($data['body'])) {
            $unknown = array_diff(TemplateRenderer::unknown($data['body']), self::EXTRA[$automation->trigger] ?? []);
            if ($unknown) {
                throw ValidationException::withMessages(['body' => 'Unknown placeholder: {'.implode('}, {', $unknown).'}']);
            }
        }
        $automation->fill(collect($data)->except('config')->all());
        if (isset($data['config'])) {
            $automation->config = array_merge($automation->config ?? [], $data['config']);
        }
        $automation->unsetRelation('template');
        if ($automation->enabled) {
            if (! $automation->available) {
                throw ValidationException::withMessages(['enabled' => 'This automation needs a feature the site does not have yet.']);
            }
            if (blank($automation->text())) {
                throw ValidationException::withMessages(['body' => 'Write the SMS text, or choose an approved template, before switching it on.']);
            }
        }
        $automation->save();

        return response()->json($automation->load('template:id,name,status'));
    }
}
