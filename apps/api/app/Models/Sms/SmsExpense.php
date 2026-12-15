<?php

namespace App\Models\Sms;

use Illuminate\Database\Eloquent\Model;

class SmsExpense extends Model
{
    protected $table = 'sms_expenses';

    protected $fillable = ['message_id', 'campaign_id', 'provider_id', 'branch_id', 'department_id', 'spent_on', 'segments', 'amount', 'source'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:4', 'spent_on' => 'date'];
    }
}
