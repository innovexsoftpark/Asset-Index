<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A visitor's report that a listing is wrong (fake, already sold, wrong price, duplicate). */
class Report extends Model
{
    public const REASONS = ['fake', 'sold', 'wrong_price', 'duplicate', 'other'];

    public const STATUSES = ['open', 'resolved', 'dismissed'];

    protected $fillable = ['listing_id', 'user_id', 'reason', 'details', 'status'];

    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class)->withTrashed();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
