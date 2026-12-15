<?php

namespace Tests\Feature;

use App\Models\Inquiry;
use App\Models\Lead;
use App\Models\Listing;
use App\Models\NewsletterSubscriber;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CrmTest extends TestCase
{
    use RefreshDatabase;

    public function test_contact_and_advertise_forms_create_leads(): void
    {
        $this->postJson('/api/v1/leads', [
            'source' => 'advertise', 'name' => 'Karim', 'phone' => '01812345678',
            'role' => 'agent', 'volume' => '2-10', 'message' => 'Flats in Mirpur',
        ])->assertCreated();

        $this->assertSame('new', Lead::sole()->status);
    }

    public function test_a_lead_needs_a_known_source_and_a_valid_phone(): void
    {
        $this->postJson('/api/v1/leads', ['source' => 'spam', 'name' => 'X', 'phone' => '123'])
            ->assertJsonValidationErrors(['source', 'phone']);
    }

    public function test_newsletter_signup_is_idempotent(): void
    {
        $this->postJson('/api/v1/newsletter', ['email' => 'A@Example.com'])->assertCreated();
        $this->postJson('/api/v1/newsletter', ['email' => 'a@example.com'])->assertCreated();

        $this->assertSame(1, NewsletterSubscriber::count());
    }

    public function test_a_buyer_can_request_a_visit(): void
    {
        $listing = Listing::factory()->create(['status' => 'published', 'published_at' => now()]);

        $this->postJson("/api/v1/listings/{$listing->slug}/inquiries", [
            'name' => 'Rina', 'phone' => '01712345678', 'message' => 'Can I see it on Friday?',
            'preferred_visit_at' => now()->addDays(3)->setTime(11, 0)->toIso8601String(),
        ])->assertCreated()->assertJsonPath('message', 'Your visit request was sent. We will call you to confirm the time.');

        $this->assertNotNull(Inquiry::sole()->preferred_visit_at);
    }

    public function test_only_admins_open_the_crm(): void
    {
        $this->getJson('/api/v1/admin/crm/summary')->assertUnauthorized();

        Sanctum::actingAs(User::factory()->create(['role' => 'seller']));
        $this->getJson('/api/v1/admin/crm/summary')->assertForbidden();
    }

    public function test_admin_sees_summary_and_follow_ups_and_updates_a_lead(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $due = Lead::create(['source' => 'contact', 'name' => 'A', 'phone' => '01712345678', 'follow_up_at' => now()->subHour()]);
        Lead::create(['source' => 'contact', 'name' => 'B', 'phone' => '01712345679', 'follow_up_at' => now()->addDays(2)]);

        $this->getJson('/api/v1/admin/crm/summary')
            ->assertOk()
            ->assertJsonPath('kinds.leads.total', 2)
            ->assertJsonPath('kinds.leads.by_status.new', 2)
            ->assertJsonPath('follow_ups_due', 1);

        $this->getJson('/api/v1/admin/crm/leads?due=1')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $due->id);

        $this->patchJson("/api/v1/admin/crm/leads/{$due->id}", ['status' => 'contacted', 'notes' => 'Called, wants a 3 bed'])
            ->assertOk()->assertJsonPath('status', 'contacted');

        $this->patchJson("/api/v1/admin/crm/leads/{$due->id}", ['status' => 'maybe'])->assertJsonValidationErrors('status');
        $this->getJson('/api/v1/admin/crm/unknown')->assertNotFound();
    }

    public function test_admin_works_a_lead_through_the_pipeline(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'name' => 'Rafi']);
        Sanctum::actingAs($admin);
        $lead = Lead::create(['source' => 'advertise', 'name' => 'Karim', 'phone' => '01812345678',
            'email' => 'k@example.com', 'message' => 'We have twenty flats in Mirpur to list each month']);
        $cold = Lead::create(['source' => 'contact', 'name' => 'Old', 'phone' => '01812345679']);
        $cold->forceFill(['created_at' => now()->subDays(30)])->save();

        $board = $this->getJson('/api/v1/admin/crm/pipeline')->assertOk();
        $board->assertJsonPath('cards.0.id', $lead->id)       // hottest first
            ->assertJsonPath('cards.0.score', 50)                // 10 email + 10 message + 15 advertise + 15 new
            ->assertJsonPath('cards.1.score', 0)
            ->assertJsonPath('stages.0.key', 'new')
            ->assertJsonPath('stages.0.count', 2)
            ->assertJsonPath('team.0.name', 'Rafi');

        // Move stage, set value and owner: both changes are logged.
        $this->patchJson("/api/v1/admin/crm/leads/{$lead->id}", [
            'status' => 'negotiation', 'deal_value' => 250000, 'assigned_to' => $admin->id,
        ])->assertOk()->assertJsonPath('deal_value', 250000);

        $this->postJson("/api/v1/admin/crm/leads/{$lead->id}/activities", ['type' => 'call', 'body' => 'Agreed a 3 month package'])
            ->assertCreated()->assertJsonPath('user.name', 'Rafi');
        $this->postJson("/api/v1/admin/crm/leads/{$lead->id}/activities", ['type' => 'stage', 'body' => 'x'])
            ->assertJsonValidationErrors('type');

        $this->getJson("/api/v1/admin/crm/leads/{$lead->id}/activities")->assertOk()->assertJsonCount(3)
            ->assertJsonPath('0.type', 'call');

        $board = $this->getJson('/api/v1/admin/crm/pipeline')->assertOk();
        $negotiation = collect($board->json('stages'))->firstWhere('key', 'negotiation');
        $this->assertSame(['key' => 'negotiation', 'count' => 1, 'value' => 250000], $negotiation);

        // Only admins can own a lead.
        $seller = User::factory()->create(['role' => 'seller']);
        $this->patchJson("/api/v1/admin/crm/leads/{$lead->id}", ['assigned_to' => $seller->id])
            ->assertJsonValidationErrors('assigned_to');
    }
}
