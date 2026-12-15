<?php

namespace Tests\Feature;

use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ListingMediaTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    public function test_owner_uploads_photos_first_becomes_cover(): void
    {
        Sanctum::actingAs($owner = User::factory()->create());
        $listing = Listing::factory()->for($owner)->create();

        $media = $this->post("/api/v1/listings/{$listing->slug}/media", [
            'photos' => [UploadedFile::fake()->image('a.jpg', 3000, 2000), UploadedFile::fake()->image('b.png', 800, 600)],
        ], ['Accept' => 'application/json'])->assertCreated()->json('data');

        $this->assertCount(2, $media);
        $this->assertTrue($media[0]['is_cover']);
        $this->assertFalse($media[1]['is_cover']);

        // Stored as JPEG, shrunk to 2000px on the long side, never cropped (3:2 kept).
        $path = $listing->media()->first()->path;
        Storage::disk('public')->assertExists($path);
        [$w, $h] = getimagesizefromstring(Storage::disk('public')->get($path));
        $this->assertSame([2000, 1333], [$w, $h]);
        $this->assertStringEndsWith('.jpg', $path);

        $this->getJson("/api/v1/listings/{$listing->slug}")->assertJsonCount(2, 'data.media')
            ->assertJsonPath('data.cover_url', $media[0]['url']);
    }

    public function test_cover_and_order_can_change_and_delete_moves_cover(): void
    {
        Sanctum::actingAs($owner = User::factory()->create());
        $listing = Listing::factory()->for($owner)->create();
        $ids = collect($this->post("/api/v1/listings/{$listing->slug}/media", [
            'photos' => [UploadedFile::fake()->image('a.jpg', 800, 600), UploadedFile::fake()->image('b.jpg', 800, 600)],
        ], ['Accept' => 'application/json'])->json('data'))->pluck('id');

        $this->patchJson("/api/v1/listings/{$listing->slug}/media", ['cover_id' => $ids[1], 'order' => [$ids[1], $ids[0]]])
            ->assertOk()->assertJsonPath('data.0.id', $ids[1])->assertJsonPath('data.0.is_cover', true);

        $this->deleteJson("/api/v1/listings/{$listing->slug}/media/{$ids[1]}")
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.is_cover', true);
    }

    public function test_non_images_and_strangers_are_refused(): void
    {
        $listing = Listing::factory()->create();
        Sanctum::actingAs(User::factory()->create());
        $this->post("/api/v1/listings/{$listing->slug}/media", ['photos' => [UploadedFile::fake()->image('a.jpg', 800, 600)]], ['Accept' => 'application/json'])
            ->assertNotFound();

        Sanctum::actingAs($listing->user);
        $this->post("/api/v1/listings/{$listing->slug}/media", ['photos' => [UploadedFile::fake()->create('x.pdf', 10, 'application/pdf')]], ['Accept' => 'application/json'])
            ->assertUnprocessable();
    }
}
