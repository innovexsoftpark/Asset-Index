<?php

namespace App\Models\Sms;

use Illuminate\Database\Eloquent\Model;

/** A provider setting typed into the admin screen. The value is encrypted with the app key. */
class SmsProviderSetting extends Model
{
    protected $fillable = ['provider_id', 'key', 'value'];

    protected $hidden = ['value'];

    protected function casts(): array
    {
        return ['value' => 'encrypted'];
    }
}
