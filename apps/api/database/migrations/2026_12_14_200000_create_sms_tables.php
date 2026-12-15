<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Bulk SMS: contacts with consent, templates, campaigns, the message log,
 * gateways and their costs. The send queue itself is Laravel's jobs table and
 * staff changes go to the existing audit_logs table.
 *
 * Money is stored in taka with 4 decimals, because SMS rates are often a
 * fraction of a taka per segment.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sms_providers', function (Blueprint $t) {
            $t->id();
            $t->string('key', 40)->unique(); // matches config('sms.providers')
            $t->string('name', 80);
            $t->boolean('is_active')->default(false);
            $t->boolean('is_default')->default(false);
            $t->unsignedSmallInteger('priority')->default(10); // lower = tried first when switching
            $t->decimal('balance', 14, 4)->nullable();
            $t->timestamp('balance_checked_at')->nullable();
            $t->timestamp('last_test_at')->nullable();
            $t->boolean('last_test_ok')->nullable();
            $t->string('last_test_message', 500)->nullable();
            $t->timestamps();
        });

        Schema::create('sms_provider_settings', function (Blueprint $t) {
            $t->id();
            $t->foreignId('provider_id')->constrained('sms_providers')->cascadeOnDelete();
            $t->string('key', 60);
            $t->text('value'); // encrypted with the app key
            $t->timestamps();
            $t->unique(['provider_id', 'key']);
        });

        Schema::create('sms_sender_ids', function (Blueprint $t) {
            $t->id();
            $t->foreignId('provider_id')->constrained('sms_providers')->cascadeOnDelete();
            $t->string('sender_id', 40);
            $t->string('type', 20)->default('non_masking'); // masking, non_masking
            $t->boolean('approved')->default(false); // approved by the provider/operator
            $t->decimal('rate_gsm', 10, 4)->nullable(); // taka per segment, English text
            $t->decimal('rate_unicode', 10, 4)->nullable(); // taka per segment, Bangla text
            $t->boolean('is_default')->default(false);
            $t->timestamps();
            $t->unique(['provider_id', 'sender_id']);
        });

        Schema::create('sms_contacts', function (Blueprint $t) {
            $t->id();
            $t->string('phone', 16)->unique(); // +8801XXXXXXXXX
            $t->string('name', 120)->nullable();
            $t->string('email', 190)->nullable();
            $t->string('category', 30)->default('customer');
            $t->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('owner_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('location', 120)->nullable();
            $t->string('interest', 30)->nullable(); // land, flat, house, plot, commercial, car
            $t->unsignedBigInteger('budget_min')->nullable();
            $t->unsignedBigInteger('budget_max')->nullable();
            $t->json('tags')->nullable();
            $t->string('consent_status', 20)->default('unknown'); // unknown, granted, revoked
            $t->timestamp('consent_at')->nullable();
            $t->timestamp('opted_out_at')->nullable();
            $t->string('language', 5)->nullable(); // bn, en
            $t->string('source_type', 30)->nullable(); // import, manual, lead, inquiry, home_loan, user
            $t->unsignedBigInteger('source_id')->nullable();
            $t->text('notes')->nullable();
            $t->timestamps();
            $t->index(['consent_status', 'category']);
            $t->index('branch_id');
        });

        Schema::create('sms_contact_groups', function (Blueprint $t) {
            $t->id();
            $t->string('name', 80);
            $t->string('description', 255)->nullable();
            $t->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('sms_group_members', function (Blueprint $t) {
            $t->foreignId('group_id')->constrained('sms_contact_groups')->cascadeOnDelete();
            $t->foreignId('contact_id')->constrained('sms_contacts')->cascadeOnDelete();
            $t->timestamp('created_at')->nullable();
            $t->primary(['group_id', 'contact_id']);
        });

        Schema::create('sms_templates', function (Blueprint $t) {
            $t->id();
            $t->string('name', 120);
            $t->string('category', 30);
            $t->string('type', 20)->default('promotional'); // promotional, transactional
            $t->text('body');
            $t->string('status', 20)->default('draft'); // draft, approved
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('approved_at')->nullable();
            $t->timestamps();
        });

        Schema::create('sms_campaigns', function (Blueprint $t) {
            $t->id();
            $t->string('name', 120);
            $t->text('description')->nullable();
            $t->string('type', 20)->default('promotional');
            $t->text('body');
            $t->foreignId('template_id')->nullable()->constrained('sms_templates')->nullOnDelete();
            $t->foreignId('listing_id')->nullable()->constrained()->nullOnDelete(); // fills {property_*}/{car_model}
            $t->json('audience'); // filters chosen in the composer
            $t->foreignId('provider_id')->nullable()->constrained('sms_providers')->nullOnDelete();
            $t->foreignId('sender_id')->nullable()->constrained('sms_sender_ids')->nullOnDelete();
            $t->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $t->string('status', 20)->default('draft');
            // draft, pending_approval, approved, rejected, scheduled, sending, paused, completed, cancelled
            $t->timestamp('scheduled_at')->nullable();
            $t->unsignedInteger('estimated_recipients')->default(0);
            $t->unsignedInteger('estimated_segments')->default(0);
            $t->decimal('estimated_cost', 14, 4)->nullable();
            $t->unsignedInteger('total_recipients')->default(0);
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamp('approved_at')->nullable();
            $t->timestamp('started_at')->nullable();
            $t->timestamp('completed_at')->nullable();
            $t->timestamps();
            $t->index(['status', 'scheduled_at']);
        });

        Schema::create('sms_campaign_recipients', function (Blueprint $t) {
            $t->id();
            $t->foreignId('campaign_id')->constrained('sms_campaigns')->cascadeOnDelete();
            $t->foreignId('contact_id')->nullable()->constrained('sms_contacts')->nullOnDelete();
            $t->string('phone', 16);
            $t->foreignId('message_id')->nullable(); // set once queued
            $t->timestamps();
            $t->unique(['campaign_id', 'phone']); // never twice in one campaign
        });

        Schema::create('sms_messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('campaign_id')->nullable()->constrained('sms_campaigns')->nullOnDelete();
            $t->foreignId('automation_id')->nullable();
            $t->foreignId('contact_id')->nullable()->constrained('sms_contacts')->nullOnDelete();
            $t->string('phone', 16);
            $t->text('body');
            $t->string('type', 20); // promotional, transactional
            $t->string('encoding', 10); // gsm, unicode
            $t->unsignedSmallInteger('segments');
            $t->string('status', 20)->default('queued');
            // queued, sending, sent, delivered, failed, cancelled, demo
            $t->foreignId('provider_id')->nullable()->constrained('sms_providers')->nullOnDelete();
            $t->foreignId('sender_id')->nullable()->constrained('sms_sender_ids')->nullOnDelete();
            $t->string('provider_message_id', 120)->nullable();
            $t->decimal('cost', 12, 4)->nullable();
            $t->string('cost_source', 20)->nullable(); // provider, rate
            $t->unsignedTinyInteger('attempts')->default(0);
            $t->string('error', 500)->nullable();
            $t->boolean('is_test')->default(false);
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $t->string('idempotency_key', 80)->nullable()->unique();
            $t->timestamp('sent_at')->nullable();
            $t->timestamp('delivered_at')->nullable();
            $t->timestamps();
            $t->index(['status', 'created_at']);
            $t->index('provider_message_id');
        });

        Schema::table('sms_campaign_recipients', function (Blueprint $t) {
            $t->foreign('message_id')->references('id')->on('sms_messages')->nullOnDelete();
        });

        Schema::create('sms_delivery_reports', function (Blueprint $t) {
            $t->id();
            $t->foreignId('message_id')->nullable()->constrained('sms_messages')->nullOnDelete();
            $t->foreignId('provider_id')->nullable()->constrained('sms_providers')->nullOnDelete();
            $t->string('provider_message_id', 120)->nullable();
            $t->string('status', 20);
            $t->json('payload');
            $t->timestamps();
        });

        Schema::create('sms_automations', function (Blueprint $t) {
            $t->id();
            $t->string('trigger', 40)->unique();
            $t->string('name', 120);
            $t->string('type', 20)->default('transactional');
            $t->boolean('enabled')->default(false);
            $t->boolean('available')->default(true); // false = the feature it listens to is not built yet
            $t->foreignId('template_id')->nullable()->constrained('sms_templates')->nullOnDelete();
            $t->text('body')->nullable(); // used when no template is chosen
            $t->unsignedInteger('delay_minutes')->default(0);
            $t->json('config')->nullable();
            $t->timestamps();
        });

        Schema::table('sms_messages', function (Blueprint $t) {
            $t->foreign('automation_id')->references('id')->on('sms_automations')->nullOnDelete();
        });

        Schema::create('sms_automation_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('automation_id')->constrained('sms_automations')->cascadeOnDelete();
            $t->foreignId('message_id')->nullable()->constrained('sms_messages')->nullOnDelete();
            $t->string('subject_type', 40)->nullable();
            $t->unsignedBigInteger('subject_id')->nullable();
            $t->string('result', 20); // queued, skipped
            $t->string('reason', 255)->nullable();
            $t->timestamps();
            $t->unique(['automation_id', 'subject_type', 'subject_id']); // one SMS per trigger per record
        });

        Schema::create('sms_balance_transactions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('provider_id')->constrained('sms_providers')->cascadeOnDelete();
            $t->string('type', 20); // purchase, adjustment, provider_check
            $t->decimal('amount', 14, 4); // taka paid (purchase) or balance seen (check)
            $t->unsignedInteger('sms_credits')->nullable();
            $t->string('reference', 120)->nullable(); // invoice or receipt number
            $t->string('note', 255)->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('sms_expenses', function (Blueprint $t) {
            $t->id();
            $t->foreignId('message_id')->unique()->constrained('sms_messages')->cascadeOnDelete();
            $t->foreignId('campaign_id')->nullable()->constrained('sms_campaigns')->nullOnDelete();
            $t->foreignId('provider_id')->nullable()->constrained('sms_providers')->nullOnDelete();
            $t->foreignId('branch_id')->nullable()->constrained()->nullOnDelete();
            $t->foreignId('department_id')->nullable()->constrained()->nullOnDelete();
            $t->date('spent_on');
            $t->unsignedSmallInteger('segments');
            $t->decimal('amount', 12, 4);
            $t->string('source', 20); // provider = billed amount from the gateway, rate = sender ID rate
            $t->timestamps();
            $t->index('spent_on');
        });

        Schema::create('sms_approvals', function (Blueprint $t) {
            $t->id();
            $t->foreignId('campaign_id')->constrained('sms_campaigns')->cascadeOnDelete();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('action', 20); // submitted, approved, rejected
            $t->string('note', 500)->nullable();
            $t->timestamps();
        });

        Schema::create('sms_suppression_list', function (Blueprint $t) {
            $t->id();
            $t->string('phone', 16)->unique();
            $t->string('reason', 30); // opt_out, complaint, invalid, manual
            $t->string('note', 255)->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });

        Schema::create('sms_consent_records', function (Blueprint $t) {
            $t->id();
            $t->foreignId('contact_id')->nullable()->constrained('sms_contacts')->nullOnDelete();
            $t->string('phone', 16);
            $t->string('action', 20); // granted, revoked
            $t->string('source', 40); // form, import, staff, sms_reply
            $t->string('evidence', 500)->nullable();
            $t->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $t->string('ip', 45)->nullable();
            $t->timestamps();
            $t->index('phone');
        });
    }

    public function down(): void
    {
        Schema::table('sms_messages', fn (Blueprint $t) => $t->dropForeign(['automation_id']));
        Schema::table('sms_campaign_recipients', fn (Blueprint $t) => $t->dropForeign(['message_id']));
        foreach ([
            'sms_consent_records', 'sms_suppression_list', 'sms_approvals', 'sms_expenses', 'sms_balance_transactions',
            'sms_automation_logs', 'sms_automations', 'sms_delivery_reports', 'sms_messages', 'sms_campaign_recipients',
            'sms_campaigns', 'sms_templates', 'sms_group_members', 'sms_contact_groups', 'sms_contacts',
            'sms_sender_ids', 'sms_provider_settings', 'sms_providers',
        ] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
