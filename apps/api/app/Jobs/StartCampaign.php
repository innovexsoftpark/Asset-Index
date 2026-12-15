<?php

namespace App\Jobs;

use App\Models\Sms\SmsCampaign;
use App\Models\Sms\SmsMessage;
use App\Sms\Audience;
use App\Sms\SegmentCounter;
use App\Sms\SmsSender;
use App\Sms\TemplateRenderer;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;

/**
 * Freezes a campaign's recipient list, writes one queued message per number
 * and hands them to SendSmsBatch in batches. Consent and suppression are
 * checked again here, at send time, not only when the campaign was written.
 */
class StartCampaign implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public int $campaignId) {}

    public function handle(): void
    {
        $campaign = SmsCampaign::with('listing', 'sender', 'creator')->find($this->campaignId);
        if (! $campaign || ! in_array($campaign->status, ['approved', 'scheduled'], true)) {
            return;
        }
        if (! $campaign->provider_id) {
            // Normally fixed at submit; a campaign without one uses the default route.
            [$provider, $sender] = app(SmsSender::class)->route(null, $campaign->sender);
            $campaign->update(['provider_id' => $provider->id, 'sender_id' => $sender?->id]);
        }
        $campaign->update(['status' => 'sending', 'started_at' => now()]);

        $eligible = Audience::eligible($campaign->audience, $campaign->type, $campaign->creator)->orderBy('id');
        $batch = [];
        $total = 0;

        foreach ($eligible->lazyById(500) as $contact) {
            $id = DB::transaction(function () use ($campaign, $contact) {
                $inserted = DB::table('sms_campaign_recipients')->insertOrIgnore([
                    'campaign_id' => $campaign->id, 'contact_id' => $contact->id, 'phone' => $contact->phone,
                    'created_at' => now(), 'updated_at' => now(),
                ]);
                if (! $inserted) {
                    return null; // already in this campaign (restart after a crash)
                }
                $text = TemplateRenderer::render($campaign->body, $contact, $campaign->listing);
                $count = SegmentCounter::count($text);
                $message = SmsMessage::create([
                    'campaign_id' => $campaign->id, 'contact_id' => $contact->id, 'phone' => $contact->phone,
                    'body' => $text, 'type' => $campaign->type, 'encoding' => $count['encoding'],
                    'segments' => max(1, $count['segments']), 'status' => 'queued',
                    'provider_id' => $campaign->provider_id, 'sender_id' => $campaign->sender_id,
                    'created_by' => $campaign->created_by, 'branch_id' => $campaign->branch_id ?? $contact->branch_id,
                    'idempotency_key' => "c{$campaign->id}-{$contact->phone}",
                ]);
                DB::table('sms_campaign_recipients')->where('campaign_id', $campaign->id)->where('phone', $contact->phone)
                    ->update(['message_id' => $message->id]);

                return $message->id;
            });

            if ($id) {
                $batch[] = $id;
                $total++;
            }
            if (count($batch) >= config('sms.batch_size')) {
                SendSmsBatch::dispatch($batch);
                $batch = [];
            }
        }
        if ($batch) {
            SendSmsBatch::dispatch($batch);
        }

        $campaign->update(['total_recipients' => $campaign->recipients()->count()]);
        if ($total === 0 && ! $campaign->messages()->whereIn('status', ['queued', 'sending'])->exists()) {
            $campaign->update(['status' => 'completed', 'completed_at' => now()]);
        }
    }
}
