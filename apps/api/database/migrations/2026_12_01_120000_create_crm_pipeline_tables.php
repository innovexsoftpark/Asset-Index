<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Sales pipeline: a deal value and an owner on every kind of lead, and an
 * activity log (notes, calls, WhatsApp, emails, meetings, stage changes).
 */
return new class extends Migration
{
    private const LEAD_TABLES = ['leads', 'inquiries', 'home_loan_requests'];

    public function up(): void
    {
        foreach (self::LEAD_TABLES as $table) {
            Schema::table($table, function (Blueprint $t) {
                $t->unsignedBigInteger('deal_value')->nullable(); // whole taka
                $t->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            });
        }

        Schema::create('crm_activities', function (Blueprint $table) {
            $table->id();
            $table->string('subject_kind', 20); // leads, inquiries, home-loans
            $table->unsignedBigInteger('subject_id');
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type', 20); // note, call, whatsapp, email, meeting, stage, assign
            $table->text('body')->nullable();
            $table->timestamps();
            $table->index(['subject_kind', 'subject_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('crm_activities');
        foreach (self::LEAD_TABLES as $table) {
            Schema::table($table, function (Blueprint $t) {
                $t->dropConstrainedForeignId('assigned_to');
                $t->dropColumn('deal_value');
            });
        }
    }
};
