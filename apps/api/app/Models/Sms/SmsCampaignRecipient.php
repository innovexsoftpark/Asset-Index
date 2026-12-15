<?php

namespace App\Models\Sms;

use Illuminate\Database\Eloquent\Model;

/** The frozen list of numbers a campaign goes to, taken when sending starts. */
class SmsCampaignRecipient extends Model
{
    protected $fillable = ['campaign_id', 'contact_id', 'phone', 'message_id'];
}
