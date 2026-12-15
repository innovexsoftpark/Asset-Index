<?php

namespace App\Sms;

/**
 * Counts SMS segments the way phone networks do.
 *
 * Text made only of GSM 03.38 characters is sent 7-bit: 160 characters in one
 * SMS, 153 per part when longer. Characters from the GSM extension table
 * ({ } [ ] ~ \ | ^ €) take two places. Anything else - Bangla included - is
 * sent as UCS-2: 70 characters in one SMS, 67 per part. Characters outside
 * the Basic Multilingual Plane (most emoji) take two UCS-2 places.
 */
final class SegmentCounter
{
    private const GSM_BASIC = "@£\$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";

    private const GSM_EXTENDED = "^{}\\[~]|€\f";

    /** @return array{encoding: string, characters: int, units: int, segments: int, per_segment: int, remaining: int} */
    public static function count(string $text): array
    {
        $chars = mb_str_split($text);
        $gsm = true;
        $units = 0;

        foreach ($chars as $c) {
            if (mb_strpos(self::GSM_BASIC, $c) !== false) {
                $units++;
            } elseif (mb_strpos(self::GSM_EXTENDED, $c) !== false) {
                $units += 2;
            } else {
                $gsm = false;
                break;
            }
        }

        if (! $gsm) {
            $units = 0;
            foreach ($chars as $c) {
                $units += mb_ord($c) > 0xFFFF ? 2 : 1;
            }
        }

        [$single, $multi] = $gsm ? [160, 153] : [70, 67];
        if ($units === 0) {
            $segments = 0;
            $per = $single;
        } elseif ($units <= $single) {
            $segments = 1;
            $per = $single;
        } else {
            $segments = (int) ceil($units / $multi);
            $per = $multi;
        }

        return [
            'encoding' => $gsm ? 'gsm' : 'unicode',
            'characters' => count($chars),
            'units' => $units,
            'segments' => $segments,
            'per_segment' => $per,
            'remaining' => $segments === 0 ? $single : $segments * $per - $units,
        ];
    }
}
