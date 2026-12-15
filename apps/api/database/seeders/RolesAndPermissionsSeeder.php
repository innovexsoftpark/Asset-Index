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
        foreach (config('permissions.permissions') as $key => [$group, $label]) {
            Permission::updateOrCreate(['key' => $key], ['group' => $group, 'label' => $label]);
        }

        foreach (config('permissions.roles') as $key => [$name, $description, $permissions]) {
            $all = $permissions === ['*'];
            $role = Role::firstOrCreate(['key' => $key], ['name' => $name, 'description' => $description, 'all_permissions' => $all]);
            if (! $all && $role->wasRecentlyCreated) {
                $role->permissions()->sync(Permission::whereIn('key', $permissions)->pluck('id'));
            }
        }
    }
}
