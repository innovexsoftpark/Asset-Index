<?php

use App\Sms\Gateways\DemoGateway;
use App\Sms\Gateways\GreenWebGateway;
use App\Sms\Gateways\SslWirelessGateway;

/*
 * Bulk SMS settings.
 *
 * Gateway credentials are read ONLY from the server environment (or from the
 * encrypted sms_provider_settings table). Never put real keys in this file or
 * anywhere in the repository.
 */
return [
    // Provider used when a campaign or automation does not pick one.
    // "demo" sends nothing: messages are recorded as demo, never as delivered.
    'default_provider' => env('SMS_DEFAULT_PROVIDER', 'demo'),

    // Messages handed to the gateway per minute (all campaigns together).
    'rate_per_minute' => (int) env('SMS_RATE_PER_MINUTE', 300),

    // Messages per background job.
    'batch_size' => (int) env('SMS_BATCH_SIZE', 100),

    // Attempts per message before it is marked failed.
    'max_attempts' => (int) env('SMS_MAX_ATTEMPTS', 3),

    // Promotional campaigns with more eligible recipients than this need an
    // approver before they can be sent. 0 = every promotional campaign.
    'approval_threshold' => (int) env('SMS_APPROVAL_THRESHOLD', 100),

    // Shared secret the provider must send with delivery reports and replies
    // (?token=...). Webhooks are refused while this is empty.
    'webhook_token' => env('SMS_WEBHOOK_TOKEN'),

    // Replies that mean "stop sending me SMS". Matched as the whole message,
    // ignoring case and spaces.
    'opt_out_keywords' => ['STOP', 'STOP ALL', 'UNSUBSCRIBE', 'UNSUB', 'CANCEL', 'END', 'QUIT', 'বন্ধ', 'বাতিল'],

    // Placeholder values that do not come from the contact.
    'company_name' => env('SMS_COMPANY_NAME', 'Asset Index'),
    'contact_number' => env('SMS_CONTACT_NUMBER', '01971-871496'),

    'providers' => [
        'demo' => [
            'name' => 'Demo mode (sends nothing)',
            'driver' => DemoGateway::class,
        ],
        'ssl_wireless' => [
            'name' => 'SSL Wireless',
            'driver' => SslWirelessGateway::class,
            'api_url' => env('SSL_WIRELESS_API_URL', 'https://smsplus.sslwireless.com'),
            'api_token' => env('SSL_WIRELESS_API_TOKEN'),
            'sid' => env('SSL_WIRELESS_SID'),
        ],
        'greenweb' => [
            'name' => 'GreenWeb',
            'driver' => GreenWebGateway::class,
            'api_url' => env('GREENWEB_API_URL', 'https://api.greenweb.com.bd'),
            'api_token' => env('GREENWEB_API_TOKEN'),
        ],
    ],
];
