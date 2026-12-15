<?php

namespace App\Models\Sms;

use Illuminate\Database\Eloquent\Model;

class SmsSuppression extends Model
{
    protected $table = 'sms_suppression_list';

    protected $fillable = ['phone', 'reason', 'note', 'created_by'];

    protected function casts(): array
    {
        return [];
    }
}
