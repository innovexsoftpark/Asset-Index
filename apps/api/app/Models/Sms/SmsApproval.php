<?php

namespace App\Models\Sms;

use Illuminate\Database\Eloquent\Model;

class SmsApproval extends Model
{
    protected $table = 'sms_approvals';

    protected $fillable = ['campaign_id', 'user_id', 'action', 'note'];

    protected function casts(): array
    {
        return [];
    }
}
