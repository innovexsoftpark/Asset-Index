<?php

namespace App\Models\Sms;

use App\Models\Concerns\Auditable;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class SmsContactGroup extends Model
{
    use Auditable;

    protected $fillable = ['name', 'description', 'branch_id', 'created_by'];

    public function contacts(): BelongsToMany
    {
        return $this->belongsToMany(SmsContact::class, 'sms_group_members', 'group_id', 'contact_id')->withPivot('created_at');
    }

    public function scopeVisibleTo(Builder $q, User $user): Builder
    {
        if ($user->hasPermission('sms.all-branches') || ! $user->branch_id) {
            return $q;
        }

        return $q->where(fn ($w) => $w->where('branch_id', $user->branch_id)->orWhereNull('branch_id'));
    }
}
