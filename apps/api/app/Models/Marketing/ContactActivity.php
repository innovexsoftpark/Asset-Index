<?php

namespace App\Models\Marketing;

use App\Models\Contact;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One line on a contact's timeline. */
class ContactActivity extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['contact_id', 'type', 'channel', 'summary', 'meta', 'user_id'];

    protected function casts(): array
    {
        return ['meta' => 'array'];
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function log(Contact $contact, string $type, string $summary, ?string $channel = null, ?array $meta = null, ?int $userId = null): self
    {
        return self::create([
            'contact_id' => $contact->id, 'type' => $type, 'channel' => $channel, 'summary' => mb_substr($summary, 0, 255),
            'meta' => $meta, 'user_id' => $userId ?? auth()->id(),
        ]);
    }
}
