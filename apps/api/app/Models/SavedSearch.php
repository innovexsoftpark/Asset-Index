<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SavedSearch extends Model
{
    /** Search filters a saved search may keep: the same ones GET /listings accepts. */
    public const FILTERS = ['vertical', 'purpose', 'type', 'location', 'make', 'condition', 'bedrooms', 'q', 'min_price', 'max_price', 'sort'];

    public const MAX_PER_USER = 20;

    protected $fillable = ['user_id', 'name', 'filters'];

    protected function casts(): array
    {
        return ['filters' => 'array'];
    }
}
