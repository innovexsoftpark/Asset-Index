<?php

namespace App\Models;

use Database\Factories\ListingFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Listing extends Model
{
    /** @use HasFactory<ListingFactory> */
    use HasFactory, SoftDeletes;

    public const VERTICAL_PROPERTY = 'property';

    public const VERTICAL_CAR = 'car';

    public const VERTICALS = [self::VERTICAL_PROPERTY, self::VERTICAL_CAR];

    public const PURPOSES = ['sale', 'rent'];

    public const STATUS_DRAFT = 'draft';

    public const STATUS_PENDING = 'pending';

    public const STATUS_PUBLISHED = 'published';

    public const STATUS_REJECTED = 'rejected';

    public const STATUS_SOLD = 'sold';

    public const STATUS_EXPIRED = 'expired';

    protected $fillable = [
        'user_id', 'agency_id', 'vertical', 'purpose', 'title', 'slug', 'description', 'price',
        'price_negotiable', 'status', 'rejection_reason', 'location_id', 'address', 'latitude',
        'longitude', 'published_at', 'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'price_negotiable' => 'boolean',
            'latitude' => 'float',
            'longitude' => 'float',
            'published_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    public function property(): HasOne
    {
        return $this->hasOne(PropertyDetail::class);
    }

    public function car(): HasOne
    {
        return $this->hasOne(CarDetail::class);
    }

    public function media(): HasMany
    {
        return $this->hasMany(ListingMedia::class)->orderBy('position');
    }

    public function amenities(): BelongsToMany
    {
        return $this->belongsToMany(Amenity::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    public function moderationLogs(): HasMany
    {
        return $this->hasMany(ModerationLog::class)->latest();
    }

    public function inquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class);
    }

    /** Only listings the public may see: approved, and not past their expiry date. */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_PUBLISHED)
            ->where(fn (Builder $q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()));
    }
}
