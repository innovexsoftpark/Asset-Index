<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

/**
 * Creates the permissions and starting roles from config/permissions.php.
 * Safe to run again: it adds what is missing and never removes a permission
 * an admin gave a role by hand.
 */
class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        $added = [];
        foreach (config('permissions.permissions') as $key => [$group, $label]) {
            $permission = Permission::updateOrCreate(['key' => $key], ['group' => $group, 'label' => $label]);
            if ($permission->wasRecentlyCreated) {
                $added[] = $key;
            }
        }

        foreach (config('permissions.roles') as $key => [$name, $description, $permissions]) {
            $all = $permissions === ['*'];
            $role = Role::firstOrCreate(['key' => $key], ['name' => $name, 'description' => $description, 'all_permissions' => $all]);
            if (! $all && $role->wasRecentlyCreated) {
                $role->permissions()->sync(Permission::whereIn('key', $permissions)->pluck('id'));
            } elseif (! $all) {
                // A role that already existed gets only the permissions that are
                // new in this run, so edits an admin made by hand are kept.
                $new = array_intersect($permissions, $added);
                $role->permissions()->syncWithoutDetaching(Permission::whereIn('key', $new)->pluck('id'));
            }
        }
    }
}
