<?php

namespace App\Models\Sms;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;

class SmsTemplate extends Model
{
    use Auditable;

    public const CATEGORIES = [
        'welcome', 'registration', 'property_inquiry', 'car_inquiry', 'new_property', 'new_car', 'booking',
        'site_visit_reminder', 'payment_confirmation', 'follow_up', 'agent_registration', 'promotional',
        'special_campaign', 'birthday', 'customer_service',
    ];

    protected $fillable = ['name', 'category', 'type', 'body', 'status', 'created_by', 'approved_by', 'approved_at'];

    protected function casts(): array
    {
        return ['approved_at' => 'datetime'];
    }
}
