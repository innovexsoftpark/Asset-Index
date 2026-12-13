<?php

namespace Tests\Feature;

use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_favorites_add_list_and_remove(): void
    {
        $listing = Listing::factory()->create();
        $pending = Listing::factory()->pending()->create();
        Sanctum::actingAs(User::factory()->create());

        $this->postJson("/api/v1/listings/{$pending->slug}/favorite")->assertNotFound();
        $this->postJson("/api/v1/listings/{$listing->slug}/favorite")->assertCreated();
        $this->postJson("/api/v1/listings/{$listing->slug}/favorite")->assertCreated(); // saving twice is harmless

        $this->getJson('/api/v1/me/favorites')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/me/favorites/slugs')->assertExactJson(['data' => [$listing->slug]]);

        $this->deleteJson("/api/v1/listings/{$listing->slug}/favorite")->assertOk();
        $this->getJson('/api/v1/me/favorites')->assertJsonCount(0, 'data');
    }

    public function test_saved_searches_keep_only_known_filters(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $id = $this->postJson('/api/v1/me/saved-searches', [
            'name' => 'Flats in Uttara',
            'filters' => ['vertical' => 'property', 'location' => 'dhaka-uttara', 'max_price' => 8000000, 'evil' => 'x', 'q' => ''],
        ])->assertCreated()->assertJsonPath('data.filters', ['vertical' => 'property', 'location' => 'dhaka-uttara', 'max_price' => 8000000])->json('data.id');

        $this->getJson('/api/v1/me/saved-searches')->assertJsonCount(1, 'data');
        $this->deleteJson("/api/v1/me/saved-searches/{$id}")->assertOk();
        $this->getJson('/api/v1/me/saved-searches')->assertJsonCount(0, 'data');
    }

    public function test_seller_sees_inquiries_on_own_listings_only(): void
    {
        $mine = Listing::factory()->create();
        $other = Listing::factory()->create();
        $this->postJson("/api/v1/listings/{$mine->slug}/inquiries", ['name' => 'Rahim', 'phone' => '01711111111', 'message' => 'Is it still available?'])->assertCreated();
        $this->postJson("/api/v1/listings/{$other->slug}/inquiries", ['name' => 'Karim', 'phone' => '01722222222', 'message' => 'Can I visit on Friday?'])->assertCreated();

        Sanctum::actingAs($mine->user);
        $this->getJson('/api/v1/me/inquiries')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Rahim')->assertJsonPath('data.0.listing.slug', $mine->slug);
    }

    public function test_profile_update_cannot_make_an_admin(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'buyer']));

        $this->patchJson('/api/v1/auth/me', ['name' => 'New Name', 'phone' => '01812345678', 'role' => 'seller'])
            ->assertOk()->assertJsonPath('data.role', 'seller')->assertJsonPath('data.name', 'New Name');
        $this->patchJson('/api/v1/auth/me', ['role' => 'admin'])->assertUnprocessable();
    }

    public function test_password_change_needs_the_current_password(): void
    {
        $user = User::factory()->create(['password' => 'old-password']);
        $token = $user->createToken('t')->plainTextToken;

        $this->withToken($token)->putJson('/api/v1/auth/password', ['current_password' => 'wrong-one', 'password' => 'new-password', 'password_confirmation' => 'new-password'])
            ->assertUnprocessable()->assertJsonValidationErrors('current_password');
        $this->withToken($token)->putJson('/api/v1/auth/password', ['current_password' => 'old-password', 'password' => 'new-password', 'password_confirmation' => 'new-password'])
            ->assertOk();

        $this->postJson('/api/v1/auth/login', ['email' => $user->email, 'password' => 'new-password'])->assertOk();
    }
}
