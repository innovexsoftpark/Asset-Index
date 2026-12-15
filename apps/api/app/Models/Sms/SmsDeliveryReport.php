<?php

namespace App\Models\Sms;

use Illuminate\Database\Eloquent\Model;

class SmsDeliveryReport extends Model
{
    protected $table = 'sms_delivery_reports';

    protected $fillable = ['message_id', 'provider_id', 'provider_message_id', 'status', 'payload'];

    protected function casts(): array
    {
        return ['payload' => 'array'];
    }
}
