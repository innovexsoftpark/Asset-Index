<?php

namespace Tests\Feature;

use App\Models\Listing;
use App\Models\Location;
use App\Models\User;
use Database\Seeders\LocationSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ListingManageTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $extra = []): array
    {
        return [
            'purpose' => 'sale',
            'title' => 'Bright three bedroom flat near the lake',
            'description' => 'South facing flat on the fifth floor with a lift, generator and one car parking.',
            'price' => 9_500_000,
            'location_id' => Location::where('slug', 'dhaka-uttara')->value('id'),
            'property' => ['type' => 'flat', 'size' => 1350, 'size_unit' => 'sqft', 'bedrooms' => 3],
            ...$extra,
        ];
    }

    private function ownListing(User $owner): Listing
    {
        $listing = Listing::factory()->for($owner)->create(['location_id' => Location::where('slug', 'dhaka-uttara')->value('id')]);
        $listing->property()->create(['type' => 'flat', 'size' => 1200, 'size_unit' => 'sqft', 'bedrooms' => 2]);

        return $listing;
    }

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(LocationSeeder::class);
    }

    public function test_owner_edit_goes_back_to_moderation(): void
    {
        Sanctum::actingAs($owner = User::factory()->create());
        $listing = $this->ownListing($owner);

        $this->putJson("/api/v1/listings/{$listing->slug}", $this->payload(['price' => 9_000_000]))
            ->assertOk()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.price', 9_000_000)
            ->assertJsonPath('data.property.bedrooms', 3);
    }

    public function test_the_kind_of_listing_cannot_change_on_edit(): void
    {
        Sanctum::actingAs($owner = User::factory()->create());
        $listing = $this->ownListing($owner);

        // A property listing stays a property: car fields are refused.
        $this->putJson("/api/v1/listings/{$listing->slug}", $this->payload(['vertical' => 'car', 'car' => ['year' => 2020]]))
            ->assertUnprocessable()->assertJsonValidationErrors('car');
    }

    public function test_others_cannot_edit_delete_or_mark_sold(): void
    {
        $listing = $this->ownListing(User::factory()->create());
        Sanctum::actingAs(User::factory()->create());

        $this->putJson("/api/v1/listings/{$listing->slug}", $this->payload())->assertNotFound();
        $this->deleteJson("/api/v1/listings/{$listing->slug}")->assertNotFound();
        $this->postJson("/api/v1/listings/{$listing->slug}/sold")->assertNotFound();
    }

    public function test_owner_marks_sold_and_it_leaves_search(): void
    {
        Sanctum::actingAs($owner = User::factory()->create());
        $listing = $this->ownListing($owner);

        $this->postJson("/api/v1/listings/{$listing->slug}/sold")->assertOk()->assertJsonPath('data.status', 'sold');
        $this->getJson("/api/v1/listings/{$listing->slug}")->assertNotFound();
        $this->putJson("/api/v1/listings/{$listing->slug}", $this->payload())->assertUnprocessable();
        $this->getJson('/api/v1/me/listings?status=sold')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_owner_deletes_softly(): void
    {
        Sanctum::actingAs($owner = User::factory()->create());
        $listing = $this->ownListing($owner);

        $this->deleteJson("/api/v1/listings/{$listing->slug}")->assertOk();
        $this->assertSoftDeleted($listing);
        $this->getJson('/api/v1/me/listings')->assertJsonCount(0, 'data');
    }

    public function test_owner_sees_own_pending_listing_with_rejection_reason(): void
    {
        Sanctum::actingAs($owner = User::factory()->create());
        $listing = Listing::factory()->for($owner)->create(['status' => 'rejected', 'rejection_reason' => 'Photos are blurry.']);

        $this->getJson("/api/v1/me/listings/{$listing->slug}")
            ->assertOk()->assertJsonPath('data.rejection_reason', 'Photos are blurry.');
    }
}
