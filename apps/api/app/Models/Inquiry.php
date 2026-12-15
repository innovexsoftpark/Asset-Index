<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Inquiry extends Model
{
    protected $fillable = ['listing_id', 'user_id', 'name', 'phone', 'email', 'message', 'preferred_visit_at', 'status', 'notes', 'follow_up_at', 'deal_value', 'assigned_to'];

    protected function casts(): array
    {
        return ['preferred_visit_at' => 'datetime', 'follow_up_at' => 'datetime'];
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class);
    }
}
