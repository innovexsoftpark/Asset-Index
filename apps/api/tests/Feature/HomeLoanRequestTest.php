<?php

namespace Tests\Feature;

use App\Models\HomeLoanRequest;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HomeLoanRequestTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_consultation_request_is_saved(): void
    {
        $this->postJson('/api/v1/home-loan-requests', [
            'name' => 'Rahim Uddin', 'phone' => '01712345678', 'employment' => 'salaried',
            'monthly_income' => 120000, 'property_price' => 9000000, 'loan_amount' => 6000000,
        ])->assertCreated();

        $this->assertSame('new', HomeLoanRequest::sole()->status);
    }

    public function test_it_needs_a_valid_phone_and_employment(): void
    {
        $this->postJson('/api/v1/home-loan-requests', ['name' => 'Rahim', 'phone' => '12345', 'employment' => 'pilot'])
            ->assertJsonValidationErrors(['phone', 'employment']);
        $this->assertSame(0, HomeLoanRequest::count());
    }

    public function test_property_type_and_current_emis_are_saved(): void
    {
        $this->postJson('/api/v1/home-loan-requests', [
            'name' => 'Rahim Uddin', 'phone' => '01712345678', 'employment' => 'abroad',
            'property_type' => 'flat', 'existing_emi' => 15000,
        ])->assertCreated();

        $r = HomeLoanRequest::sole();
        $this->assertSame('flat', $r->property_type);
        $this->assertSame(15000, (int) $r->existing_emi);
    }

    public function test_it_rejects_an_unknown_property_type(): void
    {
        $this->postJson('/api/v1/home-loan-requests', [
            'name' => 'Rahim', 'phone' => '01712345678', 'employment' => 'salaried', 'property_type' => 'boat',
        ])->assertJsonValidationErrors(['property_type']);
    }
}
