<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One entry in a lead's history: a note, a logged call, or a stage change. */
class CrmActivity extends Model
{
    /** Types a person can log by hand. 'stage' and 'assign' are written by the system. */
    public const MANUAL_TYPES = ['note', 'call', 'whatsapp', 'email', 'meeting'];

    protected $fillable = ['subject_kind', 'subject_id', 'user_id', 'type', 'body'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
