<?php

namespace App\Sms\Gateways;

use App\Models\Sms\SmsProvider;
use Illuminate\Support\Collection;

/** Picks and builds gateways. */
class GatewayManager
{
    public function for(SmsProvider $provider): SmsGateway
    {
        $class = config("sms.providers.{$provider->key}.driver");
        if (! $class || ! is_subclass_of($class, SmsGateway::class)) {
            throw new GatewayException("No SMS driver for provider {$provider->key}.");
        }

        return new $class($provider->loadMissing('settings'));
    }

    /** The provider to use when none is chosen: the default active one, else demo. */
    public function defaultProvider(): SmsProvider
    {
        return SmsProvider::where('is_active', true)->orderByDesc('is_default')->orderBy('priority')->first()
            ?? SmsProvider::firstOrCreate(['key' => 'demo'], ['name' => config('sms.providers.demo.name'), 'is_active' => true]);
    }

    /** Other real, connected, active providers to switch to when one is down. @return Collection<int, SmsProvider> */
    public function fallbacks(SmsProvider $failed): Collection
    {
        if ($failed->isDemo()) {
            return collect();
        }

        return SmsProvider::where('is_active', true)->where('id', '!=', $failed->id)->where('key', '!=', 'demo')
            ->where('last_test_ok', true)->orderBy('priority')->get();
    }
}
