<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Jobs\SendSmsBatch;
use App\Jobs\StartCampaign;
use App\Models\Listing;
use App\Models\Sms\SmsApproval;
use App\Models\Sms\SmsCampaign;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsProvider;
use App\Models\Sms\SmsSenderId;
use App\Models\User;
use App\Sms\Audience;
use App\Sms\Estimator;
use App\Sms\PhoneNumber;
use App\Sms\SegmentCounter;
use App\Sms\SmsSender;
use App\Sms\TemplateRenderer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Campaign life cycle:
 * draft -> (submit) -> pending_approval | approved -> (send) -> scheduled | sending -> completed
 * pending_approval -> rejected (back to editing); sending <-> paused; most states -> cancelled.
 */
class SmsCampaignController extends Controller
{
    private const LISTING_PLACEHOLDERS = '/\{(property_id|property_location|property_price|car_model|agent_name)\}/';

    public function __construct(private SmsSender $sender) {}

    public function index(Request $request): JsonResponse
    {
        $q = SmsCampaign::visibleTo($request->user())->with('creator:id,name', 'approver:id,name')->orderByDesc('id');
        if ($s = $request->query('status')) {
            $q->where('status', $s);
        }

        return response()->json($q->paginate(25)->through(fn ($c) => $c->setAttribute('progress', $this->counts($c))));
    }

    public function show(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $campaign->load('creator:id,name', 'approver:id,name', 'listing:id,title', 'provider:id,name,key', 'sender:id,sender_id',
            'approvals.user:id,name');

        return response()->json($campaign->setAttribute('progress', $this->counts($campaign)));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $user = $request->user();
        $campaign = SmsCampaign::create($data + [
            'status' => 'draft', 'created_by' => $user->id,
            'branch_id' => $user->hasPermission('sms.all-branches') ? ($data['audience']['branch_id'] ?? null) : $user->branch_id,
        ]);

        return response()->json($campaign, 201);
    }

    public function update(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $this->mustBe($campaign, SmsCampaign::EDITABLE, 'Only a draft or rejected campaign can be edited.');
        $campaign->update($this->validated($request, true) + ['status' => 'draft']);

        return response()->json($campaign);
    }

    public function destroy(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $this->mustBe($campaign, SmsCampaign::EDITABLE, 'Only a draft or rejected campaign can be deleted. Cancel it instead.');
        $campaign->delete();

        return response()->json(null, 204);
    }

    /** Recipients, segments and cost for text and audience not yet saved (the composer calls this as you type). */
    public function estimate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'body' => ['required', 'string', 'max:1600'],
            'type' => ['required', Rule::in(['transactional', 'promotional'])],
            'audience' => ['required', 'array'],
            'listing_id' => ['nullable', 'integer', 'exists:listings,id'],
            'provider_id' => ['nullable', 'integer', 'exists:sms_providers,id'],
            'sender_id' => ['nullable', 'integer', 'exists:sms_sender_ids,id'],
        ]);

        return response()->json($this->estimateFor($request->user(), $data));
    }

    /** Test SMS to staff phones only, so a "test" can never reach a customer without consent. */
    public function test(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $data = $request->validate(['phones' => ['required', 'array', 'min:1', 'max:5'], 'phones.*' => ['string', 'max:20']]);
        $staff = User::whereNotNull('phone')->pluck('phone')->map(fn ($p) => PhoneNumber::normalize($p))->filter()->all();
        $sent = [];
        foreach ($data['phones'] as $raw) {
            $phone = PhoneNumber::normalize($raw);
            if (! $phone || ! in_array($phone, $staff, true)) {
                throw ValidationException::withMessages(['phones' => "Test SMS go only to staff phone numbers saved on a staff account ({$raw} is not one)."]);
            }
            $contact = SmsContact::where('phone', $phone)->first();
            $text = '[TEST] '.TemplateRenderer::render($campaign->body, $contact, $campaign->listing);
            $message = $this->sender->queue($phone, $text, $campaign->type, [
                'contact' => $contact, 'campaign_id' => $campaign->id, 'is_test' => true, 'created_by' => $request->user()->id,
                'provider' => $campaign->provider, 'sender' => $campaign->sender,
            ]);
            $sent[] = ['phone' => PhoneNumber::display($phone), 'message_id' => $message->id];
        }

        return response()->json(['queued' => $sent]);
    }

    /** Checks everything, freezes the estimate, and asks for approval where the rules need it. */
    public function submit(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $this->mustBe($campaign, SmsCampaign::EDITABLE, 'This campaign was already submitted.');
        $user = $request->user();

        if ($unknown = TemplateRenderer::unknown($campaign->body)) {
            throw ValidationException::withMessages(['body' => 'Unknown placeholder: {'.implode('}, {', $unknown).'}']);
        }
        if (! $campaign->listing_id && preg_match(self::LISTING_PLACEHOLDERS, $campaign->body)) {
            throw ValidationException::withMessages(['listing_id' => 'The text uses listing details. Choose the listing it is about.']);
        }
        [$provider, $senderId] = $this->sender->route($campaign->provider, $campaign->sender);
        $estimate = $this->estimateFor($user, $campaign->only(['body', 'type', 'audience', 'listing_id']) + [
            'provider_id' => $provider->id, 'sender_id' => $senderId?->id,
        ]);
        if ($estimate['recipients'] === 0) {
            throw ValidationException::withMessages(['audience' => 'No one in this audience can get this SMS. Check consent and filters.']);
        }
        foreach (['gsm', 'unicode'] as $enc) {
            if ($estimate["{$enc}_segments"] > 0) {
                $this->sender->assertRate($provider, $senderId, $enc);
            }
        }

        $large = $campaign->type === 'promotional' && $estimate['recipients'] > config('sms.approval_threshold');
        $needsApproval = ! $user->hasPermission('sms.campaigns.approve') || $large;

        DB::transaction(function () use ($campaign, $user, $provider, $senderId, $estimate, $needsApproval, $large) {
            $campaign->update([
                'provider_id' => $provider->id, 'sender_id' => $senderId?->id,
                'estimated_recipients' => $estimate['recipients'], 'estimated_segments' => $estimate['segments'],
                'estimated_cost' => $estimate['cost'],
                'status' => $needsApproval ? 'pending_approval' : 'approved',
                'approved_by' => $needsApproval ? null : $user->id, 'approved_at' => $needsApproval ? null : now(),
            ]);
            SmsApproval::create(['campaign_id' => $campaign->id, 'user_id' => $user->id, 'action' => 'submitted',
                'note' => $large ? 'Large promotional campaign: needs a second person to approve.' : null]);
            if (! $needsApproval) {
                SmsApproval::create(['campaign_id' => $campaign->id, 'user_id' => $user->id, 'action' => 'approved', 'note' => 'Approved by the sender (approval rights).']);
            }
        });

        return response()->json(['campaign' => $campaign->fresh(), 'estimate' => $estimate]);
    }

    public function approve(Request $request, SmsCampaign $campaign): JsonResponse
    {
        return $this->decide($request, $campaign, 'approved');
    }

    public function reject(Request $request, SmsCampaign $campaign): JsonResponse
    {
        return $this->decide($request, $campaign, 'rejected');
    }

    /** Send now, or at scheduled_at (Bangladesh time accepted as ISO 8601). */
    public function send(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $user = $request->user();
        abort_unless($campaign->created_by === $user->id || $user->hasPermission('sms.campaigns.approve'), 403, 'Only the author or an approver can start this campaign.');
        $this->mustBe($campaign, ['approved', 'scheduled'], 'Only an approved campaign can be sent.');
        $data = $request->validate(['scheduled_at' => ['nullable', 'date', 'after:now']]);

        // The audience may have grown since approval; a big jump needs a fresh approval.
        $now = Audience::eligible($campaign->audience, $campaign->type, $campaign->creator)->count();
        if ($campaign->type === 'promotional' && $now > config('sms.approval_threshold') && $now > (int) ($campaign->estimated_recipients * 1.1) + 10) {
            $campaign->update(['status' => 'draft']);
            throw ValidationException::withMessages(['audience' => "The audience grew from {$campaign->estimated_recipients} to {$now} since approval. Submit it again."]);
        }

        if (! empty($data['scheduled_at'])) {
            $campaign->update(['status' => 'scheduled', 'scheduled_at' => $data['scheduled_at']]);
        } else {
            $campaign->update(['status' => 'approved', 'scheduled_at' => null]);
            StartCampaign::dispatch($campaign->id);
        }
        SmsApproval::create(['campaign_id' => $campaign->id, 'user_id' => $user->id, 'action' => empty($data['scheduled_at']) ? 'sent' : 'scheduled']);

        return response()->json($campaign->fresh()->setAttribute('progress', $this->counts($campaign)));
    }

    public function pause(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $this->mustBe($campaign, ['sending'], 'Only a campaign that is sending can be paused.');
        $campaign->update(['status' => 'paused']);
        SmsApproval::create(['campaign_id' => $campaign->id, 'user_id' => $request->user()->id, 'action' => 'paused']);

        return response()->json($campaign->setAttribute('progress', $this->counts($campaign)));
    }

    public function resume(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $this->mustBe($campaign, ['paused'], 'Only a paused campaign can be resumed.');
        $campaign->update(['status' => 'sending']);
        $campaign->messages()->where('status', 'queued')->orderBy('id')->pluck('id')
            ->chunk(config('sms.batch_size'))->each(fn ($ids) => SendSmsBatch::dispatch($ids->values()->all()));
        SmsApproval::create(['campaign_id' => $campaign->id, 'user_id' => $request->user()->id, 'action' => 'resumed']);

        return response()->json($campaign->setAttribute('progress', $this->counts($campaign)));
    }

    public function cancel(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $this->mustBe($campaign, ['pending_approval', 'approved', 'scheduled', 'sending', 'paused'], 'This campaign cannot be cancelled now.');
        DB::transaction(function () use ($campaign, $request) {
            $campaign->update(['status' => 'cancelled', 'completed_at' => now()]);
            $campaign->messages()->where('status', 'queued')->update(['status' => 'cancelled']);
            SmsApproval::create(['campaign_id' => $campaign->id, 'user_id' => $request->user()->id, 'action' => 'cancelled']);
        });

        return response()->json($campaign->setAttribute('progress', $this->counts($campaign)));
    }

    public function progress(Request $request, SmsCampaign $campaign): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);

        return response()->json(['status' => $campaign->status, 'total_recipients' => $campaign->total_recipients] + $this->counts($campaign));
    }

    private function decide(Request $request, SmsCampaign $campaign, string $action): JsonResponse
    {
        $this->authorizeCampaign($request, $campaign);
        $this->mustBe($campaign, ['pending_approval'], 'This campaign is not waiting for approval.');
        $user = $request->user();
        if ($campaign->created_by === $user->id && ! in_array('*', $user->permissionKeys(), true)) {
            abort(403, 'Someone else must approve or reject your own campaign.');
        }
        $data = $request->validate(['note' => [$action === 'rejected' ? 'required' : 'nullable', 'string', 'max:1000']]);
        DB::transaction(function () use ($campaign, $user, $action, $data) {
            $campaign->update($action === 'approved'
                ? ['status' => 'approved', 'approved_by' => $user->id, 'approved_at' => now()]
                : ['status' => 'rejected', 'approved_by' => null, 'approved_at' => null]);
            SmsApproval::create(['campaign_id' => $campaign->id, 'user_id' => $user->id, 'action' => $action, 'note' => $data['note'] ?? null]);
        });

        return response()->json($campaign->fresh());
    }

    private function estimateFor(User $user, array $data): array
    {
        $listing = ! empty($data['listing_id']) ? Listing::find($data['listing_id']) : null;
        $provider = ! empty($data['provider_id']) ? SmsProvider::find($data['provider_id']) : null;
        $sender = ! empty($data['sender_id']) ? SmsSenderId::find($data['sender_id']) : null;
        try {
            [$provider, $sender] = $this->sender->route($provider, $sender);
        } catch (ValidationException) {
            // A switched-off provider still gets an estimate; submit refuses it.
        }
        $provider ??= SmsProvider::where('key', 'demo')->first();
        $audience = $data['audience'] ?? ['mode' => 'all'];
        $breakdown = Audience::breakdown($audience, $data['type'], $user);
        $estimate = Estimator::estimate(Audience::eligible($audience, $data['type'], $user), $data['body'], $listing, $sender, (bool) $provider?->isDemo());

        return $estimate + [
            'breakdown' => $breakdown,
            'demo' => (bool) $provider?->isDemo(),
            'provider' => $provider?->only(['id', 'name', 'key']),
            'sender' => $sender?->only(['id', 'sender_id', 'rate_gsm', 'rate_unicode']),
            'text' => SegmentCounter::count($data['body']),
            'unknown_placeholders' => TemplateRenderer::unknown($data['body']),
            'needs_approval' => $data['type'] === 'promotional' && $estimate['recipients'] > config('sms.approval_threshold')
                || ! $user->hasPermission('sms.campaigns.approve'),
        ];
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        $data = $request->validate([
            'name' => [$req, 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'type' => [$req, Rule::in(['transactional', 'promotional'])],
            'body' => [$req, 'string', 'max:1600'],
            'template_id' => ['nullable', 'integer', 'exists:sms_templates,id'],
            'listing_id' => ['nullable', 'integer', 'exists:listings,id'],
            'provider_id' => ['nullable', 'integer', 'exists:sms_providers,id'],
            'sender_id' => ['nullable', 'integer', 'exists:sms_sender_ids,id'],
            'audience' => [$req, 'array'],
            'audience.mode' => ['required_with:audience', Rule::in(['all', 'groups', 'contacts'])],
            'audience.group_ids' => ['array'], 'audience.group_ids.*' => ['integer'],
            'audience.contact_ids' => ['array', 'max:5000'], 'audience.contact_ids.*' => ['integer'],
            'audience.categories' => ['array'], 'audience.categories.*' => [Rule::in(SmsContact::CATEGORIES)],
            'audience.interests' => ['array'], 'audience.interests.*' => [Rule::in(SmsContact::INTERESTS)],
            'audience.locations' => ['array', 'max:20'], 'audience.locations.*' => ['string', 'max:80'],
            'audience.budget_min' => ['nullable', 'integer', 'min:0'],
            'audience.budget_max' => ['nullable', 'integer', 'min:0'],
            'audience.branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'audience.owner_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);
        if (isset($data['body']) && $unknown = TemplateRenderer::unknown($data['body'])) {
            throw ValidationException::withMessages(['body' => 'Unknown placeholder: {'.implode('}, {', $unknown).'}']);
        }

        return $data;
    }

    private function counts(SmsCampaign $campaign): array
    {
        $rows = $campaign->messages()->where('is_test', false)
            ->selectRaw('status, count(*) as n, coalesce(sum(segments),0) as seg, coalesce(sum(cost),0) as cost')->groupBy('status')->get()->keyBy('status');
        $n = fn (string $s) => (int) ($rows[$s]->n ?? 0);
        $total = (int) $rows->sum('n');
        $done = $n('sent') + $n('delivered') + $n('failed') + $n('demo') + $n('cancelled');

        return [
            'total' => $total, 'queued' => $n('queued') + $n('sending'), 'sent' => $n('sent'), 'delivered' => $n('delivered'),
            'failed' => $n('failed'), 'demo' => $n('demo'), 'cancelled' => $n('cancelled'),
            'percent' => $total ? round($done * 100 / $total, 1) : 0,
            'segments' => (int) $rows->sum('seg'), 'cost' => round((float) $rows->sum('cost'), 4),
        ];
    }

    private function mustBe(SmsCampaign $campaign, array $statuses, string $message): void
    {
        if (! in_array($campaign->status, $statuses, true)) {
            throw ValidationException::withMessages(['status' => $message]);
        }
    }

    private function authorizeCampaign(Request $request, SmsCampaign $campaign): void
    {
        abort_unless(SmsCampaign::visibleTo($request->user())->whereKey($campaign->id)->exists(), 404);
    }
}
