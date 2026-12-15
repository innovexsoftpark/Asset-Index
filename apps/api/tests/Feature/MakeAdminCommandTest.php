<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MakeAdminCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_makes_an_existing_user_admin(): void
    {
        $user = User::factory()->create(['email' => 'owner@example.com']);

        $this->artisan('user:make-admin', ['email' => ' Owner@Example.com '])->assertExitCode(0);

        $this->assertTrue($user->fresh()->isAdmin());
    }

    public function test_it_refuses_an_unknown_email(): void
    {
        $this->artisan('user:make-admin', ['email' => 'nobody@example.com'])->assertExitCode(1);
    }
}
