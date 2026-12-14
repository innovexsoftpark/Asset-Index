<?php

namespace App\Models\Sms;

use Illuminate\Database\Eloquent\Model;

class SmsConsentRecord extends Model
{
    protected $table = 'sms_consent_records';

    protected $fillable = ['contact_id', 'phone', 'action', 'source', 'evidence', 'recorded_by', 'ip'];

    protected function casts(): array
    {
        return [];
    }
}
