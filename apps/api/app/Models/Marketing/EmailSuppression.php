<?php

namespace App\Models\Marketing;

use Illuminate\Database\Eloquent\Model;

/** An address that must never get marketing email. Stored lower-case. */
class EmailSuppression extends Model
{
    protected $fillable = ['email', 'reason', 'note', 'created_by'];

    public static function has(?string $email): bool
    {
        return $email !== null && $email !== '' && self::where('email', mb_strtolower(trim($email)))->exists();
    }
}
