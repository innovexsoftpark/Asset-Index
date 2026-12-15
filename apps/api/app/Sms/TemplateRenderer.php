<?php

namespace App\Sms;

use App\Models\Listing;
use App\Models\Sms\SmsContact;

/** Fills {placeholders} in SMS text. Unknown placeholders are left as typed so a preview shows them. */
final class TemplateRenderer
{
    public const PLACEHOLDERS = [
        'customer_name', 'customer_phone', 'property_id', 'property_location', 'property_price',
        'car_model', 'agent_name', 'company_name', 'contact_number',
    ];

    /** @param array<string, string|null> $extra */
    public static function render(string $text, ?SmsContact $contact = null, ?Listing $listing = null, array $extra = []): string
    {
        $values = self::values($contact, $listing, $extra);

        return preg_replace_callback('/\{([a-z_]+)\}/', function ($m) use ($values) {
            return array_key_exists($m[1], $values) ? (string) $values[$m[1]] : $m[0];
        }, $text);
    }

    /** Placeholders in the text that this module does not know. */
    public static function unknown(string $text): array
    {
        preg_match_all('/\{([a-z_]+)\}/', $text, $m);

        return array_values(array_diff(array_unique($m[1]), self::PLACEHOLDERS));
    }

    /** @return array<string, string> */
    private static function values(?SmsContact $contact, ?Listing $listing, array $extra): array
    {
        $values = [
            'company_name' => config('sms.company_name'),
            'contact_number' => config('sms.contact_number'),
            'customer_name' => $contact?->name ?: 'Customer',
            'customer_phone' => $contact ? PhoneNumber::display($contact->phone) : '',
        ];

        if ($listing) {
            $listing->loadMissing('location', 'car.make', 'car.model', 'user');
            $values['property_id'] = 'AI-'.str_pad((string) $listing->id, 6, '0', STR_PAD_LEFT);
            $values['property_location'] = $listing->location?->name ?? (string) $listing->address;
            $values['property_price'] = 'Tk '.number_format((float) $listing->price);
            $car = trim(($listing->car?->make?->name ?? '').' '.($listing->car?->model?->name ?? ''));
            $values['car_model'] = $car !== '' ? $car : (string) $listing->title;
            $values['agent_name'] = $listing->user?->name ?? config('sms.company_name');
        }

        return array_merge($values, array_filter($extra, fn ($v) => $v !== null));
    }
}
