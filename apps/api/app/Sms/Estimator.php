<?php

namespace App\Sms;

use App\Models\Listing;
use App\Models\Sms\SmsSenderId;
use Illuminate\Database\Eloquent\Builder;

/**
 * Segments and cost before sending. Names differ in length, so every
 * recipient's text is rendered; above 20,000 recipients a 2,000-contact
 * sample is scaled up and the result is marked as sampled.
 */
class Estimator
{
    private const EXACT_LIMIT = 20000;

    /** @return array{recipients: int, segments: int, gsm_segments: int, unicode_segments: int, cost: float|null, rate_missing: bool, sampled: bool, sample: array} */
    public static function estimate(Builder $eligible, string $body, ?Listing $listing, ?SmsSenderId $sender, bool $demo): array
    {
        $recipients = (clone $eligible)->count();
        $sampled = $recipients > self::EXACT_LIMIT;
        $rows = (clone $eligible)->orderBy('id')->when($sampled, fn ($q) => $q->limit(2000));

        $gsm = 0;
        $unicode = 0;
        $seen = 0;
        $sample = null;
        foreach ($rows->cursor() as $contact) {
            $text = TemplateRenderer::render($body, $contact, $listing);
            $c = SegmentCounter::count($text);
            $c['encoding'] === 'gsm' ? $gsm += $c['segments'] : $unicode += $c['segments'];
            $sample ??= ['text' => $text, ...$c];
            $seen++;
        }

        if ($sampled && $seen > 0) {
            $factor = $recipients / $seen;
            $gsm = (int) round($gsm * $factor);
            $unicode = (int) round($unicode * $factor);
        }

        $sample ??= ['text' => TemplateRenderer::render($body, null, $listing), ...SegmentCounter::count(TemplateRenderer::render($body, null, $listing))];

        $cost = null;
        $missing = false;
        if ($demo) {
            $cost = 0.0;
        } elseif ($sender) {
            $rg = $sender->rateFor('gsm');
            $ru = $sender->rateFor('unicode');
            $missing = ($gsm > 0 && $rg === null) || ($unicode > 0 && $ru === null);
            $cost = $missing ? null : round($gsm * ($rg ?? 0) + $unicode * ($ru ?? 0), 4);
        } else {
            $missing = true;
        }

        return [
            'recipients' => $recipients,
            'segments' => $gsm + $unicode,
            'gsm_segments' => $gsm,
            'unicode_segments' => $unicode,
            'cost' => $cost,
            'rate_missing' => $missing,
            'sampled' => $sampled,
            'sample' => $sample,
        ];
    }
}
