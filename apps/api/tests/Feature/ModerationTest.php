<?php

namespace Tests\Feature;

use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ModerationTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admins_are_refused(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'seller']));
        $this->getJson('/api/v1/admin/listings')->assertForbidden();
        $this->getJson('/api/v1/admin/users')->assertForbidden();
    }

    public function test_admin_approves_pending_listing_and_it_goes_live(): void
    {
        $listing = Listing::factory()->pending()->create();
        Sanctum::actingAs($admin = User::factory()->create(['role' => 'admin']));

        $this->getJson('/api/v1/admin/listings')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.seller.email', $listing->user->email);

        $this->postJson("/api/v1/admin/listings/{$listing->id}/approve")->assertOk()->assertJsonPath('data.status', 'published');
        $this->assertNotNull($listing->fresh()->published_at);
        $this->assertDatabaseHas('moderation_logs', ['listing_id' => $listing->id, 'moderator_id' => $admin->id, 'action' => 'approved']);
        $this->getJson("/api/v1/listings/{$listing->slug}")->assertOk();
    }

    public function test_admin_rejects_with_reason_the_owner_can_see(): void
    {
        $listing = Listing::factory()->pending()->create();
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));

        $this->postJson("/api/v1/admin/listings/{$listing->id}/reject")->assertUnprocessable();
        $this->postJson("/api/v1/admin/listings/{$listing->id}/reject", ['reason' => 'The price looks wrong.'])
            ->assertOk()->assertJsonPath('data.status', 'rejected');

        Sanctum::actingAs($listing->user);
        $this->getJson("/api/v1/me/listings/{$listing->slug}")->assertJsonPath('data.rejection_reason', 'The price looks wrong.');
    }

    public function test_reports_flow_from_visitor_to_admin(): void
    {
        $listing = Listing::factory()->create();
        $this->postJson("/api/v1/listings/{$listing->slug}/reports", ['reason' => 'other'])->assertUnprocessable();
        $this->postJson("/api/v1/listings/{$listing->slug}/reports", ['reason' => 'sold'])->assertCreated();

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $id = $this->getJson('/api/v1/admin/reports')->assertOk()->assertJsonCount(1, 'data')->json('data.0.id');
        $this->patchJson("/api/v1/admin/reports/{$id}", ['status' => 'resolved'])->assertOk();
        $this->getJson('/api/v1/admin/reports')->assertJsonCount(0, 'data');
    }

    public function test_admin_suspends_a_user_who_then_cannot_sign_in(): void
    {
        $user = User::factory()->create(['email' => 'seller@example.com', 'password' => 'password123']);
        Sanctum::actingAs($admin = User::factory()->create(['role' => 'admin']));

        $this->getJson('/api/v1/admin/users?q=seller@')->assertOk()->assertJsonCount(1, 'data');
        $this->patchJson("/api/v1/admin/users/{$admin->id}", ['status' => 'suspended'])->assertUnprocessable();
        $this->patchJson("/api/v1/admin/users/{$user->id}", ['status' => 'suspended'])->assertOk();

        $this->postJson('/api/v1/auth/login', ['email' => 'seller@example.com', 'password' => 'password123'])
            ->assertUnprocessable();
    }
}
