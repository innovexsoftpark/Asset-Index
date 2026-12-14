<?php

namespace App\Jobs;

use App\Models\Sms\SmsCampaign;
use App\Models\Sms\SmsExpense;
use App\Models\Sms\SmsMessage;
use App\Sms\Gateways\GatewayException;
use App\Sms\Gateways\GatewayManager;
use App\Sms\Gateways\SendResult;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;

/**
 * Hands a batch of queued messages to their gateway.
 *
 * - Stops (leaving messages queued) when their campaign is paused, and cancels
 *   them when it is cancelled.
 * - Keeps all sending under config('sms.rate_per_minute').
 * - Retries a message that failed for a passing reason (network, provider
 *   5xx), and switches to another connected provider when one is set up.
 * - Each message is claimed with a status update first, so a message is never
 *   sent twice even if two workers pick up the same batch.
 */
class SendSmsBatch implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    /** @param list<int> $messageIds */
    public function __construct(public array $messageIds) {}

    public function handle(GatewayManager $gateways): void
    {
        $retry = [];

        foreach ($this->messageIds as $i => $id) {
            $message = SmsMessage::with('campaign', 'provider', 'sender')->find($id);
            if (! $message || $message->status !== 'queued') {
                continue;
            }

            $campaign = $message->campaign;
            if ($campaign && $campaign->status === 'cancelled') {
                $message->update(['status' => 'cancelled']);

                continue;
            }
            if ($campaign && $campaign->status === 'paused') {
                return; // resume dispatches the remaining queued messages again
            }

            if (! $this->underRateLimit()) {
                // Hand the rest back to the queue in a minute.
                self::dispatch(array_values(array_slice($this->messageIds, $i)))->delay(now()->addSeconds(60));

                return;
            }

            // Claim it: only one worker can move it from queued to sending.
            $claimed = SmsMessage::where('id', $id)->where('status', 'queued')
                ->update(['status' => 'sending', 'attempts' => DB::raw('attempts + 1'), 'updated_at' => now()]);
            if (! $claimed) {
                continue;
            }
            $message->refresh();

            $result = $this->sendVia($gateways, $message);

            if ($result->ok) {
                $this->markSent($message, $result);
            } elseif ($result->retryable && $message->attempts < config('sms.max_attempts')) {
                $message->update(['status' => 'queued', 'error' => $result->error]);
                $retry[] = $message->id;
            } else {
                $message->update(['status' => 'failed', 'error' => $result->error]);
            }
        }

        if ($retry) {
            self::dispatch($retry)->delay(now()->addMinutes(2));
        }

        $this->closeFinishedCampaigns();
    }

    private function sendVia(GatewayManager $gateways, SmsMessage $message): SendResult
    {
        $providers = collect([$message->provider])->merge($gateways->fallbacks($message->provider));
        $result = SendResult::failed('No provider available.');

        foreach ($providers as $provider) {
            try {
                $sender = $provider->id === $message->provider_id ? $message->sender : $provider->senderIds()
                    ->where('approved', true)->orderByDesc('is_default')->first();
                if ($provider->id !== $message->provider_id && $sender?->rateFor($message->encoding) === null) {
                    continue; // never switch to a provider whose cost we do not know
                }
                $result = $gateways->for($provider)->send($message->phone, $message->body, $sender?->sender_id, 'ai'.$message->id);
            } catch (GatewayException $e) {
                $result = SendResult::failed($e->getMessage());
            }

            if ($result->ok) {
                if ($provider->id !== $message->provider_id) {
                    $message->update(['provider_id' => $provider->id, 'sender_id' => $sender?->id]);
                    $message->setRelation('provider', $provider)->setRelation('sender', $sender);
                }

                return $result;
            }
            if (! $result->retryable) {
                return $result; // the provider refused this message; another one would not help
            }
        }

        return $result;
    }

    private function markSent(SmsMessage $message, SendResult $result): void
    {
        if ($result->demo) {
            $message->update(['status' => 'demo', 'provider_message_id' => $result->messageId, 'sent_at' => now(), 'error' => null]);

            return;
        }

        $rate = $message->sender?->rateFor($message->encoding);
        $cost = $result->cost ?? ($rate !== null ? round($rate * $message->segments, 4) : null);
        $source = $result->cost !== null ? 'provider' : ($rate !== null ? 'rate' : null);

        DB::transaction(function () use ($message, $result, $cost, $source) {
            $message->update([
                'status' => 'sent', 'provider_message_id' => $result->messageId, 'sent_at' => now(),
                'cost' => $cost, 'cost_source' => $source, 'error' => null,
            ]);
            if ($cost !== null) {
                SmsExpense::firstOrCreate(['message_id' => $message->id], [
                    'campaign_id' => $message->campaign_id,
                    'provider_id' => $message->provider_id,
                    'branch_id' => $message->branch_id,
                    'department_id' => $message->creator?->department_id,
                    'spent_on' => now()->toDateString(),
                    'segments' => $message->segments,
                    'amount' => $cost,
                    'source' => $source,
                ]);
            }
        });
    }

    private function underRateLimit(): bool
    {
        return RateLimiter::attempt('sms-gateway', max(1, config('sms.rate_per_minute')), fn () => true, 60) !== false;
    }

    private function closeFinishedCampaigns(): void
    {
        $ids = SmsMessage::whereIn('id', $this->messageIds)->whereNotNull('campaign_id')->distinct()->pluck('campaign_id');
        foreach ($ids as $id) {
            $open = SmsMessage::where('campaign_id', $id)->where('is_test', false)->whereIn('status', ['queued', 'sending'])->exists();
            if (! $open) {
                SmsCampaign::where('id', $id)->where('status', 'sending')->update(['status' => 'completed', 'completed_at' => now()]);
            }
        }
    }
}
