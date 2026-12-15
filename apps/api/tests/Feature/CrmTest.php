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
}
