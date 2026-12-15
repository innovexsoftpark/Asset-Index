<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class ListingMedia extends Model
{
    /** Most photos one listing may have. */
    public const MAX_PER_LISTING = 20;

    protected $table = 'listing_media';

    protected $fillable = ['listing_id', 'path', 'position', 'is_cover'];

    protected function casts(): array
    {
        return ['is_cover' => 'boolean'];
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class);
    }

    /** Disk the photos live on: "public" in development, "s3" (S3 or MinIO) in production. */
    public static function disk(): string
    {
        return config('filesystems.media_disk', 'public');
    }

    public function url(): string
    {
        // Demo and seeded rows may hold a full URL or a site path instead of a stored file.
        if (str_starts_with($this->path, 'http') || str_starts_with($this->path, '/')) {
            return $this->path;
        }

        return Storage::disk(self::disk())->url($this->path);
    }
}
