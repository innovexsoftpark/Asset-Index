<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use Auditable, HasApiTokens, HasFactory, Notifiable;

    public const ROLE_BUYER = 'buyer';

    public const ROLE_SELLER = 'seller';

    public const ROLE_AGENT = 'agent';

    public const ROLE_ADMIN = 'admin';

    public const ROLES = [self::ROLE_BUYER, self::ROLE_SELLER, self::ROLE_AGENT, self::ROLE_ADMIN];

    public const STATUSES = ['active', 'suspended'];

    /** Roles a person may choose for themselves at sign-up. */
    public const SELF_SERVICE_ROLES = [self::ROLE_BUYER, self::ROLE_SELLER, self::ROLE_AGENT];

    protected $fillable = ['name', 'email', 'password', 'phone', 'role', 'status', 'branch_id', 'department_id'];

    /** Permission keys, loaded once per request. */
    private ?array $permissionKeys = null;

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function listings(): HasMany
    {
        return $this->hasMany(Listing::class);
    }

    /** Listings this user saved with the heart button. */
    public function favorites(): BelongsToMany
    {
        return $this->belongsToMany(Listing::class, 'favorites')->withTimestamps();
    }

    public function savedSearches(): HasMany
    {
        return $this->hasMany(SavedSearch::class);
    }

    public function agencies(): BelongsToMany
    {
        return $this->belongsToMany(Agency::class, 'agency_members')->withPivot('role')->withTimestamps();
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    /**
     * Whether this user may do the action named by $key (e.g. "crm.manage").
     * The users.role "admin" column keeps full access; otherwise the user's
     * staff roles decide.
     */
    public function hasPermission(string $key): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        return in_array('*', $this->permissionKeys(), true) || in_array($key, $this->permissionKeys(), true);
    }

    /** @return list<string> every permission key this user holds ("*" = all). */
    public function permissionKeys(): array
    {
        if ($this->isAdmin()) {
            return ['*'];
        }

        if ($this->permissionKeys === null) {
            $roles = $this->roles()->with('permissions:id,key')->get();
            $this->permissionKeys = $roles->contains('all_permissions', true)
                ? ['*']
                : $roles->flatMap(fn (Role $r) => $r->permissions->pluck('key'))->unique()->values()->all();
        }

        return $this->permissionKeys;
    }

    /** Users who hold $key: admins, plus staff whose roles grant it. */
    public function scopeWithPermission(Builder $query, string $key): Builder
    {
        return $query->where(fn (Builder $q) => $q
            ->where('role', self::ROLE_ADMIN)
            ->orWhereHas('roles', fn (Builder $r) => $r
                ->where('all_permissions', true)
                ->orWhereHas('permissions', fn (Builder $p) => $p->where('key', $key))));
    }

    /** Forget the cached permission keys (after roles change). */
    public function flushPermissions(): void
    {
        $this->permissionKeys = null;
    }
}
