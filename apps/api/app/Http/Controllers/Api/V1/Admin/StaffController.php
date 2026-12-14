<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Staff accounts: who has which roles, branch and department. Staff are
 * ordinary user accounts; giving someone a role makes them staff.
 */
class StaffController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));

        $users = User::query()
            ->with(['roles:id,key,name', 'branch:id,name,code', 'department:id,name'])
            // Without a search: current staff. With one: anyone, to add them.
            ->when($q === '', fn (Builder $b) => $b->where(fn (Builder $w) => $w
                ->where('role', User::ROLE_ADMIN)->orWhereHas('roles')))
            ->when($q !== '', fn (Builder $b) => $b->where(fn (Builder $w) => $w
                ->where('email', 'ilike', "%{$q}%")->orWhere('name', 'ilike', "%{$q}%")->orWhere('phone', 'like', "%{$q}%")))
            ->when($request->query('branch_id'), fn (Builder $b, $id) => $b->where('branch_id', $id))
            ->orderBy('name')
            ->paginate(30, ['id', 'name', 'email', 'phone', 'role', 'branch_id', 'department_id']);

        return response()->json($users);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $me = $request->user();
        abort_if($me->is($user), 403, 'You cannot change your own access.');

        $data = $request->validate([
            'roles' => ['sometimes', 'array'],
            'roles.*' => ['integer', Rule::exists('roles', 'id')],
            'branch_id' => ['sometimes', 'nullable', 'integer', Rule::exists('branches', 'id')],
            'department_id' => ['sometimes', 'nullable', 'integer', Rule::exists('departments', 'id')],
        ]);

        $branchId = array_key_exists('branch_id', $data) ? $data['branch_id'] : $user->branch_id;
        if (! empty($data['department_id'])
            && Department::whereKey($data['department_id'])->value('branch_id') !== $branchId) {
            throw ValidationException::withMessages(['department_id' => 'This department belongs to another branch.']);
        }

        if (array_key_exists('roles', $data)) {
            // Nobody can hand out more than they hold themselves.
            $mine = $me->permissionKeys();
            if (! in_array('*', $mine, true)) {
                foreach (Role::with('permissions:id,key')->whereIn('id', $data['roles'])->get() as $role) {
                    $grants = $role->all_permissions ? ['*'] : $role->permissions->pluck('key')->all();
                    if (array_diff($grants, $mine)) {
                        throw ValidationException::withMessages(['roles' => "You cannot give the {$role->name} role."]);
                    }
                }
            }

            $before = $user->roles()->pluck('key')->sort()->values()->all();
            $user->roles()->sync($data['roles']);
            $after = $user->roles()->pluck('key')->sort()->values()->all();
            if ($before !== $after) {
                AuditLog::record($request, $user, ['roles' => $before], ['roles' => $after]);
            }
        }

        $user->fill(array_intersect_key($data, array_flip(['branch_id', 'department_id'])))->save();

        return response()->json($user->fresh(['roles:id,key,name', 'branch:id,name,code', 'department:id,name']));
    }
}
