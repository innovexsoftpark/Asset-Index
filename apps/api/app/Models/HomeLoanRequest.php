<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HomeLoanRequest extends Model
{
    public const EMPLOYMENT = ['salaried', 'business', 'professional', 'abroad'];

    public const PROPERTY_TYPES = ['flat', 'house', 'plot', 'construction', 'commercial'];

    protected $fillable = [
        'user_id', 'location_id', 'name', 'phone', 'email', 'employment',
        'property_type', 'monthly_income', 'existing_emi', 'property_price', 'loan_amount', 'status', 'notes', 'follow_up_at', 'deal_value', 'assigned_to',
    ];

    protected function casts(): array
    {
        return ['follow_up_at' => 'datetime'];
    }
}
