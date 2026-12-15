<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * One contact list for SMS and email (owner's decision D1 = A, 2026-12-15).
 *
 * sms_contacts becomes contacts, keeping every row, id and link (Postgres
 * moves the foreign keys with the table). The SMS columns keep their meaning:
 * consent_status / consent_at / opted_out_at are the SMS consent. Email gets
 * its own consent columns, because a "yes" to SMS is not a "yes" to email.
 * A contact needs a phone or an email; the SMS module only sees contacts with
 * a phone.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::rename('sms_contacts', 'contacts');

        Schema::table('contacts', function (Blueprint $t) {
            $t->string('phone', 16)->nullable()->change();
            $t->string('email_consent_status', 20)->default('unknown');
            $t->timestamp('email_consent_at')->nullable();
            $t->timestamp('email_opted_out_at')->nullable();
            $t->date('birthday')->nullable();
            $t->index(['email_consent_status']);
            $t->index(['created_at']);
        });
        DB::statement('CREATE INDEX contacts_email_lower_index ON contacts (lower(email))');
        DB::statement('ALTER TABLE contacts ADD CONSTRAINT contacts_phone_or_email CHECK (phone IS NOT NULL OR email IS NOT NULL)');

        // Consent records now say which channel the choice was for.
        Schema::table('sms_consent_records', function (Blueprint $t) {
            $t->string('channel', 10)->default('sms');
            $t->string('email', 190)->nullable();
            $t->string('phone', 16)->nullable()->change();
            $t->index(['email']);
        });

        // Addresses that must never get marketing email (opt-outs, complaints, hard bounces).
        Schema::create('email_suppressions', function (Blueprint $t) {
            $t->id();
            $t->string('email', 190)->unique(); // stored lower-case
            $t->string('reason', 20)->default('opt_out'); // opt_out, complaint, bounce, manual
            $t->string('note', 500)->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        // What happened to a contact, for the timeline on the contact's page.
        Schema::create('contact_activities', function (Blueprint $t) {
            $t->id();
            $t->foreignId('contact_id')->constrained('contacts')->cascadeOnDelete();
            $t->string('type', 30); // created, imported, updated, note, consent
            $t->string('channel', 10)->nullable(); // sms, email
            $t->string('summary', 255);
            $t->json('meta')->nullable();
            $t->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('created_at')->useCurrent();
            $t->index(['contact_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_activities');
        Schema::dropIfExists('email_suppressions');

        Schema::table('sms_consent_records', function (Blueprint $t) {
            $t->dropIndex(['email']);
            $t->dropColumn(['channel', 'email']);
        });

        DB::statement('ALTER TABLE contacts DROP CONSTRAINT IF EXISTS contacts_phone_or_email');
        DB::statement('DROP INDEX IF EXISTS contacts_email_lower_index');
        Schema::table('contacts', function (Blueprint $t) {
            $t->dropIndex(['email_consent_status']);
            $t->dropIndex(['created_at']);
            $t->dropColumn(['email_consent_status', 'email_consent_at', 'email_opted_out_at', 'birthday']);
        });
        // Rolling back needs every contact to have a phone again; email-only contacts are removed first.
        DB::table('contacts')->whereNull('phone')->delete();
        DB::table('sms_consent_records')->whereNull('phone')->delete();
        Schema::table('sms_consent_records', fn (Blueprint $t) => $t->string('phone', 16)->nullable(false)->change());
        Schema::table('contacts', fn (Blueprint $t) => $t->string('phone', 16)->nullable(false)->change());
        Schema::rename('contacts', 'sms_contacts');
    }
};
