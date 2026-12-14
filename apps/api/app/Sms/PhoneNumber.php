<?php

namespace App\Sms;

/**
 * Bangladesh mobile numbers.
 *
 * Accepts 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX and 008801XXXXXXXXX,
 * with spaces, dashes, dots or brackets, and Bangla digits. Always returns
 * +8801XXXXXXXXX, so the country code is never doubled.
 */
final class PhoneNumber
{
    /** Operator prefixes in use: 013-019 (013 GP, 014 Banglalink, 015 Teletalk, 016 Airtel, 017 GP, 018 Robi, 019 Banglalink). */
    private const PATTERN = '/^1[3-9]\d{8}$/';

    public static function normalize(?string $raw): ?string
    {
        if ($raw === null) {
            return null;
        }

        $digits = strtr($raw, ['০' => '0', '১' => '1', '২' => '2', '৩' => '3', '৪' => '4', '৫' => '5', '৬' => '6', '৭' => '7', '৮' => '8', '৯' => '9']);
        $digits = preg_replace('/\D+/', '', $digits);

        if (str_starts_with($digits, '00880')) {
            $digits = substr($digits, 5);
        } elseif (str_starts_with($digits, '880')) {
            $digits = substr($digits, 3);
        } elseif (str_starts_with($digits, '0')) {
            $digits = substr($digits, 1);
        }

        return preg_match(self::PATTERN, $digits) ? '+880'.$digits : null;
    }

    public static function isValid(?string $raw): bool
    {
        return self::normalize($raw) !== null;
    }

    /** +8801712345678 -> 8801712345678 (the form most BD gateways expect). */
    public static function forGateway(string $e164): string
    {
        return ltrim($e164, '+');
    }

    /** +8801712345678 -> 01712-345678 for screens. */
    public static function display(string $e164): string
    {
        $local = '0'.substr($e164, 4);

        return substr($local, 0, 5).'-'.substr($local, 5);
    }
}
