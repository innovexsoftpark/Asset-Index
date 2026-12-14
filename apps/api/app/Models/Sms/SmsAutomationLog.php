<?php

namespace App\Models\Sms;

use Illuminate\Database\Eloquent\Model;

class SmsAutomationLog extends Model
{
    protected $table = 'sms_automation_logs';

    protected $fillable = ['automation_id', 'message_id', 'subject_type', 'subject_id', 'result', 'reason'];

    protected function casts(): array
    {
        return [];
    }
}
