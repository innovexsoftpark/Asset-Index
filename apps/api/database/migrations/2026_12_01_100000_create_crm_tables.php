<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * The simple CRM: general leads (contact and advertise forms), newsletter
     * subscribers, visit requests on listings, and a follow-up date on every
     * kind of lead so the team sees who to call next.
     */
    public function up(): void
    {
        Schema::create('leads', function (Blueprint $table) {
            $table->id();
            $table->string('source', 20); // contact, advertise
            $table->string('name', 120);
            $table->string('phone', 20);
            $table->string('email', 190)->nullable();
            $table->string('role', 20)->nullable(); // owner, agent, developer, dealer
            $table->string('volume', 10)->nullable();
            $table->text('message')->nullable();
            $table->string('status', 20)->default('new');
            $table->text('notes')->nullable();
            $table->timestamp('follow_up_at')->nullable();
            $table->timestamps();
            $table->index(['status', 'created_at']);
        });

        Schema::create('newsletter_subscribers', function (Blueprint $table) {
            $table->id();
            $table->string('email', 190)->unique();
            $table->timestamp('unsubscribed_at')->nullable();
            $table->timestamps();
        });

        Schema::table('inquiries', function (Blueprint $table) {
            $table->timestamp('preferred_visit_at')->nullable()->after('message');
            $table->timestamp('follow_up_at')->nullable()->after('notes');
        });

        Schema::table('home_loan_requests', function (Blueprint $table) {
            $table->timestamp('follow_up_at')->nullable()->after('notes');
        });
    }

    public function down(): void
    {
        Schema::table('home_loan_requests', fn (Blueprint $t) => $t->dropColumn('follow_up_at'));
        Schema::table('inquiries', fn (Blueprint $t) => $t->dropColumn(['preferred_visit_at', 'follow_up_at']));
        Schema::dropIfExists('newsletter_subscribers');
        Schema::dropIfExists('leads');
    }
};
