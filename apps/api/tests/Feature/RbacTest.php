<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Branch;
use App\Models\Lead;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RbacTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolesAndPermissionsSeeder::class);
    }

    private function staff(string $roleKey, array $attrs = []): User
    {
        $user = User::factory()->create(['role' => 'buyer'] + $attrs);
        $user->roles()->attach(Role::where('key', $roleKey)->value('id'));

        return $user;
    }

    public function test_seeder_creates_roles_and_permissions_and_is_repeatable(): void
    {
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->assertSame(10, Role::count());
        $this->assertTrue(Role::where('key', 'super-admin')->value('all_permissions'));
        $this->assertEqualsCanonicalizing(
            ['listings.view', 'crm.view', 'crm.manage'],
            Role::where('key', 'sales-agent')->first()->permissions->pluck('key')->all(),
        );
    }

    public function test_permission_checks_follow_roles_and_admin_keeps_everything(): void
    {
        $agent = $this->staff('sales-agent');
        $this->assertTrue($agent->hasPermission('crm.manage'));
        $this->assertFalse($agent->hasPermission('staff.manage'));

        $this->assertTrue($this->staff('super-admin')->hasPermission('anything.at.all'));
        $this->assertTrue(User::factory()->create(['role' => 'admin'])->hasPermission('audit.view'));
        $this->assertFalse(User::factory()->create(['role' => 'seller'])->hasPermission('crm.view'));
    }

    public function test_sales_agent_can_work_the_crm_but_support_can_only_read_it(): void
    {
        $lead = Lead::create(['source' => 'contact', 'name' => 'Nila', 'phone' => '01712345678']);

        $agent = $this->staff('sales-agent', ['name' => 'Agent A']);
        Sanctum::actingAs($agent);
        $this->getJson('/api/v1/admin/crm/pipeline')->assertOk()
            ->assertJsonFragment(['name' => 'Agent A']);
        $this->patchJson("/api/v1/admin/crm/leads/{$lead->id}", ['status' => 'contacted', 'assigned_to' => $agent->id])
            ->assertOk()->assertJsonPath('assigned_to', $agent->id);

        $support = $this->staff('support');
        Sanctum::actingAs($support);
        $this->getJson('/api/v1/admin/crm/summary')->assertOk();
        $this->patchJson("/api/v1/admin/crm/leads/{$lead->id}", ['status' => 'won'])->assertForbidden();
        // A lead can only be given to someone who may work it.
        Sanctum::actingAs($agent);
        $this->patchJson("/api/v1/admin/crm/leads/{$lead->id}", ['assigned_to' => $support->id])
            ->assertJsonValidationErrors('assigned_to');
    }

    public function test_branches_and_departments_need_their_permissions_and_are_audited(): void
    {
        Sanctum::actingAs($this->staff('hr'));
        $this->getJson('/api/v1/admin/branches')->assertOk();
        $this->postJson('/api/v1/admin/branches', ['name' => 'Gulshan office', 'code' => 'GUL'])->assertForbidden();

        $boss = $this->staff('super-admin');
        Sanctum::actingAs($boss);
        $id = $this->postJson('/api/v1/admin/branches', ['name' => 'Gulshan office', 'code' => 'GUL', 'city' => 'Dhaka'])
            ->assertCreated()->json('id');
        $this->postJson('/api/v1/admin/branches', ['name' => 'Copy', 'code' => 'GUL'])->assertJsonValidationErrors('code');
        $this->postJson("/api/v1/admin/branches/{$id}/departments", ['name' => 'Sales'])->assertCreated();
        $this->postJson("/api/v1/admin/branches/{$id}/departments", ['name' => 'Sales'])->assertJsonValidationErrors('name');
        $this->getJson('/api/v1/admin/branches')->assertOk()->assertJsonPath('0.departments.0.name', 'Sales');

        $log = AuditLog::where('auditable_type', Branch::class)->sole();
        $this->assertSame([$boss->id, 'created'], [$log->user_id, $log->action]);
        $this->assertSame('GUL', $log->new_values['code']);
    }

    public function test_staff_roles_and_branch_can_be_set_but_never_your_own_or_above_your_own(): void
    {
        $branch = Branch::create(['name' => 'Uttara office', 'code' => 'UTT']);
        $dept = $branch->departments()->create(['name' => 'Sales']);
        $other = Branch::create(['name' => 'Mirpur office', 'code' => 'MIR'])->departments()->create(['name' => 'Sales']);
        $newcomer = User::factory()->create(['role' => 'buyer', 'email' => 'rina@example.com']);
        $agentRole = Role::where('key', 'sales-agent')->value('id');

        $boss = $this->staff('super-admin');
        Sanctum::actingAs($boss);
        $this->getJson('/api/v1/admin/staff?q=rina')->assertOk()->assertJsonPath('data.0.id', $newcomer->id);
        $this->patchJson("/api/v1/admin/staff/{$newcomer->id}", ['roles' => [$agentRole], 'branch_id' => $branch->id, 'department_id' => $dept->id])
            ->assertOk()->assertJsonPath('roles.0.key', 'sales-agent')->assertJsonPath('department.name', 'Sales');
        $this->patchJson("/api/v1/admin/staff/{$newcomer->id}", ['department_id' => $other->id])
            ->assertJsonValidationErrors('department_id');
        $this->patchJson("/api/v1/admin/staff/{$boss->id}", ['roles' => []])->assertForbidden();
        $this->getJson('/api/v1/admin/staff')->assertOk()->assertJsonFragment(['email' => 'rina@example.com']);

        $log = AuditLog::where(['auditable_type' => User::class, 'auditable_id' => $newcomer->id])
            ->whereNotNull('new_values->roles')->sole();
        $this->assertSame(['sales-agent'], $log->new_values['roles']);

        // A role that may manage staff still cannot hand out more than it has.
        $lead = Role::create(['key' => 'team-lead', 'name' => 'Team lead']);
        $lead->permissions()->sync(Permission::whereIn('key', ['staff.view', 'staff.manage', 'crm.view'])->pluck('id'));
        Sanctum::actingAs($this->staff('team-lead'));
        $this->patchJson("/api/v1/admin/staff/{$newcomer->id}", ['roles' => [Role::where('key', 'super-admin')->value('id')]])
            ->assertJsonValidationErrors('roles');
        $this->patchJson("/api/v1/admin/staff/{$newcomer->id}", ['roles' => [Role::where('key', 'support')->value('id')]])
            ->assertJsonValidationErrors('roles'); // support has listings.view, which a team lead lacks
    }

    public function test_roles_can_be_created_changed_and_protected(): void
    {
        Sanctum::actingAs($this->staff('branch-manager'));
        $this->postJson('/api/v1/admin/roles', ['name' => 'Telesales'])->assertForbidden();

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $role = $this->postJson('/api/v1/admin/roles', ['name' => 'Telesales', 'permissions' => ['crm.view']])
            ->assertCreated()->json();
        $this->patchJson("/api/v1/admin/roles/{$role['id']}", ['permissions' => ['crm.view', 'crm.manage']])->assertOk();
        $this->patchJson("/api/v1/admin/roles/{$role['id']}", ['permissions' => ['made.up']])->assertJsonValidationErrors('permissions.0');
        $this->getJson('/api/v1/admin/roles')->assertOk()->assertJsonFragment(['name' => 'Telesales']);

        $super = Role::where('key', 'super-admin')->first();
        $this->deleteJson("/api/v1/admin/roles/{$super->id}")->assertStatus(422);
        $this->deleteJson("/api/v1/admin/roles/{$role['id']}")->assertNoContent();

        $this->assertTrue(AuditLog::where('new_values->permissions', '!=', null)->exists());
    }

    public function test_audit_log_is_readable_only_with_permission_and_filters(): void
    {
        $boss = $this->staff('super-admin');
        Sanctum::actingAs($boss);
        Branch::create(['name' => 'Banani office', 'code' => 'BAN']);

        $this->getJson('/api/v1/admin/audit-logs?type=Branch&action=created')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.user.id', $boss->id);
        $this->getJson('/api/v1/admin/audit-logs?action=deleted')->assertOk()->assertJsonCount(0, 'data');

        Sanctum::actingAs($this->staff('sales-agent'));
        $this->getJson('/api/v1/admin/audit-logs')->assertForbidden();
        $this->getJson('/api/v1/me/permissions')->assertOk()->assertJsonPath('roles.0', 'Sales agent');
    }
}
