<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Who approved or rejected a listing, and why. */
class ModerationLog extends Model
{
    protected $fillable = ['listing_id', 'moderator_id', 'action', 'reason'];

    public function moderator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moderator_id');
    }
}
