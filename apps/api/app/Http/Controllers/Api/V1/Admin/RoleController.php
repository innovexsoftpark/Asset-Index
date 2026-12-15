<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Permission;
use App\Models\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** Staff roles and the permissions each one grants. */
class RoleController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'roles' => Role::with('permissions:id,key')->withCount('users')->orderBy('name')->get()
                ->map(fn (Role $r) => [
                    'id' => $r->id, 'key' => $r->key, 'name' => $r->name, 'description' => $r->description,
                    'all_permissions' => $r->all_permissions, 'users_count' => $r->users_count,
                    'permissions' => $r->permissions->pluck('key')->values(),
                ]),
            'permissions' => Permission::orderBy('group')->orderBy('key')->get(['key', 'group', 'label']),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $role = Role::create([
            'key' => Str::slug($data['name']).'-'.Str::lower(Str::random(4)),
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
        ]);
        $this->syncPermissions($request, $role, $data['permissions'] ?? []);

        return response()->json($role->load('permissions:id,key'), 201);
    }

    public function update(Request $request, Role $role): JsonResponse
    {
        // The super admin role always has every permission; only its text can change.
        $data = $this->validated($request, $role);
        $role->update(array_intersect_key($data, array_flip(['name', 'description'])));
        if (array_key_exists('permissions', $data) && ! $role->all_permissions) {
            $this->syncPermissions($request, $role, $data['permissions']);
        }

        return response()->json($role->load('permissions:id,key'));
    }

    public function destroy(Role $role): JsonResponse
    {
        abort_if($role->all_permissions, 422, 'The super admin role cannot be removed.');
        abort_if($role->users()->exists(), 422, 'Take this role away from its staff first.');
        $role->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request, ?Role $role = null): array
    {
        return $request->validate([
            'name' => [$role ? 'sometimes' : 'required', 'string', 'max:80', Rule::unique('roles')->ignore($role?->id)],
            'description' => ['sometimes', 'nullable', 'string', 'max:255'],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'key')],
        ]);
    }

    private function syncPermissions(Request $request, Role $role, array $keys): void
    {
        $before = $role->permissions()->pluck('key')->sort()->values()->all();
        $role->permissions()->sync(Permission::whereIn('key', $keys)->pluck('id'));
        $after = $role->permissions()->pluck('key')->sort()->values()->all();

        if ($before !== $after) {
            AuditLog::record($request, $role, ['permissions' => $before], ['permissions' => $after]);
        }
    }
}
