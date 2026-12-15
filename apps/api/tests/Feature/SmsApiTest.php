<?php

namespace Tests\Feature;

use App\Jobs\SendSmsBatch;
use App\Jobs\StartCampaign;
use App\Models\Branch;
use App\Models\Role;
use App\Models\Sms\SmsAutomation;
use App\Models\Sms\SmsCampaign;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsContactGroup;
use App\Models\Sms\SmsExpense;
use App\Models\Sms\SmsMessage;
use App\Models\Sms\SmsProvider;
use App\Models\Sms\SmsSuppression;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SmsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;
use ZipArchive;

class SmsApiTest extends TestCase
{
    use RefreshDatabase;

    private const API = '/api/v1/admin/sms';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SmsSeeder::class]);
        config(['sms.approval_threshold' => 2, 'sms.webhook_token' => 'hook-secret']);
        Http::preventStrayRequests();
    }

    private function staff(string $role, array $attrs = []): User
    {
        $user = User::factory()->create(['role' => 'buyer'] + $attrs);
        $user->roles()->attach(Role::where('key', $role)->value('id'));

        return $user;
    }

    private function consented(int $n, array $attrs = []): void
    {
        for ($i = 0; $i < $n; $i++) {
            SmsContact::create(['phone' => sprintf('+88017%08d', 10000000 + $i), 'name' => 'Customer '.$i, 'consent_status' => 'granted'] + $attrs);
        }
    }

    /** Switches SSL Wireless on with fake credentials and a priced, approved sender ID. */
    private function realProvider(): SmsProvider
    {
        config(['sms.providers.ssl_wireless.api_token' => 'test-token', 'sms.providers.ssl_wireless.sid' => 'ASSETINDEX']);
        $p = SmsProvider::where('key', 'ssl_wireless')->first();
        $p->update(['is_active' => true, 'is_default' => true, 'last_test_ok' => true]);
        SmsProvider::where('key', 'demo')->update(['is_default' => false]);
        $p->senderIds()->create(['sender_id' => 'AssetIndex', 'approved' => true, 'is_default' => true, 'rate_gsm' => 0.25, 'rate_unicode' => 0.35]);

        return $p;
    }

    public function test_csv_import_reports_created_duplicates_and_invalid_rows_without_inventing_consent(): void
    {
        Sanctum::actingAs($this->staff('marketing-executive'));
        $csv = "Mobile,Name,Interest\n01712345678,Rahim,flat\n+8801712345678,Rahim again,flat\n0171,Bad,land\n8801812345678,Karim,car\n";
        $file = UploadedFile::fake()->createWithContent('contacts.csv', $csv);

        $dry = $this->post(self::API.'/contacts/import', ['file' => $file, 'dry_run' => 1])->assertOk()->json();
        $this->assertSame([2, 1, 1], [$dry['created'], $dry['duplicates_in_file'], $dry['invalid']]);
        $this->assertSame(0, SmsContact::count());

        $file = UploadedFile::fake()->createWithContent('contacts.csv', $csv);
        $this->post(self::API.'/contacts/import', ['file' => $file])->assertOk()->assertJsonPath('created', 2);
        $this->assertEqualsCanonicalizing(['+8801712345678', '+8801812345678'], SmsContact::pluck('phone')->all());
        $this->assertSame(['unknown'], SmsContact::distinct()->pluck('consent_status')->all());
    }

    public function test_xlsx_import_reads_numbers_stored_as_numbers(): void
    {
        Sanctum::actingAs($this->staff('marketing-executive'));
        $path = tempnam(sys_get_temp_dir(), 'x').'.xlsx';
        $zip = new ZipArchive;
        $zip->open($path, ZipArchive::CREATE);
        $zip->addFromString('xl/sharedStrings.xml', '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Phone</t></si><si><t>Name</t></si><si><t>সাকিব</t></si></sst>');
        $zip->addFromString('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
            .'<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>'
            .'<row r="2"><c r="A2"><v>8.801912345678E12</v></c><c r="B2" t="s"><v>2</v></c></row>'
            .'</sheetData></worksheet>');
        $zip->close();

        $file = new UploadedFile($path, 'contacts.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true);
        $this->post(self::API.'/contacts/import', ['file' => $file])->assertOk()->assertJsonPath('created', 1);
        $this->assertSame('সাকিব', SmsContact::where('phone', '+8801912345678')->value('name'));
    }

    public function test_consent_needs_evidence_and_revoking_suppresses_the_number(): void
    {
        Sanctum::actingAs($this->staff('marketing-executive'));
        $contact = SmsContact::create(['phone' => '+8801712345678']);

        $this->postJson(self::API."/contacts/{$contact->id}/consent", ['action' => 'grant'])->assertUnprocessable();
        $this->postJson(self::API."/contacts/{$contact->id}/consent", ['action' => 'grant', 'evidence' => 'Signed form at fair'])
            ->assertOk()->assertJsonPath('consent_status', 'granted');
        $this->postJson(self::API."/contacts/{$contact->id}/consent", ['action' => 'revoke'])->assertOk();
        $this->assertSame('revoked', $contact->fresh()->consent_status);
        $this->assertTrue(SmsSuppression::where('phone', $contact->phone)->exists());
        $this->assertSame(2, $contact->consentRecords()->count());
    }

    public function test_large_promotional_campaign_needs_a_second_person_and_sends_in_demo_mode(): void
    {
        $this->consented(3);
        SmsContact::create(['phone' => '+8801899999999']); // no consent: left out
        $exec = $this->staff('marketing-manager');
        Sanctum::actingAs($exec);

        $estimate = $this->postJson(self::API.'/campaigns/estimate', [
            'body' => 'Hi {customer_name}, new flats in Uttara. Call {contact_number}', 'type' => 'promotional', 'audience' => ['mode' => 'all'],
        ])->assertOk()->json();
        $this->assertSame(3, $estimate['recipients']);
        $this->assertSame(1, $estimate['breakdown']['no_consent']);
        $this->assertTrue($estimate['demo']);
        $this->assertTrue($estimate['needs_approval']);

        $id = $this->postJson(self::API.'/campaigns', [
            'name' => 'Uttara flats', 'type' => 'promotional', 'body' => 'Hi {customer_name}, new flats in Uttara.', 'audience' => ['mode' => 'all'],
        ])->assertCreated()->json('id');
        $this->postJson(self::API."/campaigns/{$id}/submit")->assertOk()->assertJsonPath('campaign.status', 'pending_approval');

        // Nobody approves their own large campaign.
        $this->postJson(self::API."/campaigns/{$id}/approve")->assertForbidden();
        $this->postJson(self::API."/campaigns/{$id}/send")->assertUnprocessable();

        Sanctum::actingAs($this->staff('marketing-manager'));
        $this->postJson(self::API."/campaigns/{$id}/approve", ['note' => 'OK'])->assertOk();

        Sanctum::actingAs($exec);
        $this->postJson(self::API."/campaigns/{$id}/send")->assertOk();

        $campaign = SmsCampaign::find($id);
        $this->assertSame('completed', $campaign->status);
        $this->assertSame(3, $campaign->messages()->where('status', 'demo')->count());
        $this->assertSame('Hi Customer 0, new flats in Uttara.', $campaign->messages()->orderBy('id')->value('body'));
        $this->assertSame(0, SmsExpense::count()); // demo mode spends nothing and records nothing
        $this->getJson(self::API."/campaigns/{$id}/progress")->assertOk()->assertJsonPath('demo', 3)->assertJsonPath('sent', 0);
    }

    public function test_campaign_work_is_queued_in_batches_not_sent_in_the_request(): void
    {
        Queue::fake();
        config(['sms.batch_size' => 2]);
        $this->consented(5);
        Sanctum::actingAs($this->staff('super-admin'));
        $c = SmsCampaign::create(['name' => 'T', 'type' => 'transactional', 'body' => 'Hello', 'audience' => ['mode' => 'all'],
            'status' => 'approved', 'created_by' => auth()->id()]);

        $this->postJson(self::API."/campaigns/{$c->id}/send")->assertOk();
        Queue::assertPushed(StartCampaign::class, 1);
        $this->assertSame(0, SmsMessage::count());

        (new StartCampaign($c->id))->handle();
        Queue::assertPushed(SendSmsBatch::class, 3); // 2 + 2 + 1
        $this->assertSame(5, SmsMessage::where('status', 'queued')->count());
    }

    public function test_real_gateway_send_records_cost_from_the_sender_rate_and_delivery_report(): void
    {
        $provider = $this->realProvider();
        Http::fake(['smsplus.sslwireless.com/api/v3/send-sms' => Http::response([
            'status' => 'SUCCESS', 'smsinfo' => [['sms_status' => 'SUCCESS', 'reference_id' => 'R-1']],
        ])]);
        $admin = $this->staff('super-admin');
        Sanctum::actingAs($admin);

        $this->postJson(self::API.'/send', ['phone' => '01712345678', 'body' => 'আপনার মিটিং কাল ১০টায়'])->assertCreated();
        $msg = SmsMessage::first();
        $this->assertSame(['sent', 'unicode', 'R-1'], [$msg->status, $msg->encoding, $msg->provider_message_id]);
        $this->assertEqualsWithDelta(0.35, (float) $msg->cost, 0.0001);
        $this->assertSame('rate', SmsExpense::first()->source);
        Http::assertSent(fn ($r) => $r['msisdn'] === '8801712345678' && $r['csms_id'] === 'ai'.$msg->id);

        // Delivery report: refused without the token, accepted with it.
        $url = "/api/v1/sms/webhooks/{$provider->key}/delivery";
        $this->postJson($url, ['csms_id' => 'R-1', 'status' => 'DELIVERED'])->assertForbidden();
        $this->postJson($url.'?token=hook-secret', ['csms_id' => 'R-1', 'status' => 'DELIVERED'])->assertOk()->assertJsonPath('matched', true);
        $this->assertSame('delivered', $msg->fresh()->status);
    }

    public function test_gateway_outage_is_retried_then_marked_failed_without_a_cost(): void
    {
        $this->realProvider();
        config(['sms.max_attempts' => 2]);
        Http::fake(['*' => Http::response('down', 503)]);
        Sanctum::actingAs($this->staff('super-admin'));

        $this->postJson(self::API.'/send', ['phone' => '01712345678', 'body' => 'Hello'])->assertCreated();
        $msg = SmsMessage::first();
        $this->assertSame(['failed', 2], [$msg->status, $msg->attempts]);
        $this->assertNull($msg->cost);
        $this->assertSame(0, SmsExpense::count());
    }

    public function test_switches_to_the_next_connected_provider_when_one_is_down(): void
    {
        $this->realProvider();
        config(['sms.providers.greenweb.api_token' => 'gw-token']);
        $gw = SmsProvider::where('key', 'greenweb')->first();
        $gw->update(['is_active' => true, 'last_test_ok' => true]);
        $gw->senderIds()->create(['sender_id' => 'AI-GW', 'approved' => true, 'is_default' => true, 'rate_gsm' => 0.3, 'rate_unicode' => 0.4]);
        Http::fake([
            'smsplus.sslwireless.com/*' => Http::response('down', 502),
            'api.greenweb.com.bd/*' => Http::response([['status' => 'SENT', 'id' => 'G-9']]),
        ]);
        Sanctum::actingAs($this->staff('super-admin'));

        $this->postJson(self::API.'/send', ['phone' => '01712345678', 'body' => 'Hello'])->assertCreated();
        $msg = SmsMessage::first();
        $this->assertSame(['sent', $gw->id, 'G-9'], [$msg->status, $msg->provider_id, $msg->provider_message_id]);
        $this->assertEqualsWithDelta(0.3, (float) $msg->cost, 0.0001);
    }

    public function test_real_sending_is_refused_until_a_rate_is_entered(): void
    {
        $p = $this->realProvider();
        $p->senderIds()->update(['rate_gsm' => null]);
        Sanctum::actingAs($this->staff('super-admin'));
        $this->postJson(self::API.'/send', ['phone' => '01712345678', 'body' => 'Hello'])
            ->assertUnprocessable()->assertJsonValidationErrors('sender_id');
    }

    public function test_stop_reply_opts_out_and_blocks_even_direct_sms(): void
    {
        Sanctum::actingAs($this->staff('super-admin'));
        $p = $this->realProvider();
        $this->postJson("/api/v1/sms/webhooks/{$p->key}/inbound?token=hook-secret", ['msisdn' => '8801712345678', 'text' => ' stop '])
            ->assertOk()->assertJsonPath('opted_out', true);
        $this->assertTrue(SmsSuppression::where('phone', '+8801712345678')->exists());
        $this->postJson(self::API.'/send', ['phone' => '01712345678', 'body' => 'Reminder'])
            ->assertUnprocessable();
    }

    public function test_webhooks_are_refused_while_no_token_is_set(): void
    {
        config(['sms.webhook_token' => null]);
        $this->postJson('/api/v1/sms/webhooks/ssl_wireless/delivery?token=', ['csms_id' => 'x', 'status' => 'DELIVERED'])->assertStatus(503);
    }

    public function test_permissions_and_branch_limits(): void
    {
        $uttara = Branch::create(['name' => 'Uttara office', 'code' => 'UTT']);
        $mirpur = Branch::create(['name' => 'Mirpur office', 'code' => 'MIR']);
        SmsContact::create(['phone' => '+8801711111111', 'branch_id' => $uttara->id]);
        $other = SmsContact::create(['phone' => '+8801722222222', 'branch_id' => $mirpur->id]);

        Sanctum::actingAs($this->staff('sales-executive', ['branch_id' => $uttara->id]));
        $this->getJson(self::API.'/contacts')->assertOk()->assertJsonPath('total', 1);
        $this->getJson(self::API."/contacts/{$other->id}")->assertNotFound();
        $this->postJson(self::API.'/contacts', ['phone' => '01733333333'])->assertForbidden();
        $this->getJson(self::API.'/gateway')->assertForbidden();
        $this->getJson(self::API.'/reports/campaign')->assertForbidden();

        Sanctum::actingAs($this->staff('accountant'));
        $this->getJson(self::API.'/reports/monthly')->assertOk();
        $this->postJson(self::API.'/campaigns/estimate', [])->assertForbidden();

        Sanctum::actingAs($this->staff('marketing-manager'));
        $this->getJson(self::API.'/contacts')->assertOk()->assertJsonPath('total', 2);

        Sanctum::actingAs(User::factory()->create(['role' => 'buyer']));
        $this->getJson(self::API.'/dashboard')->assertForbidden();
    }

    public function test_gateway_secrets_are_write_only_and_never_claimed_connected_without_a_test(): void
    {
        Sanctum::actingAs($this->staff('super-admin'));
        $p = SmsProvider::where('key', 'greenweb')->first();
        $this->putJson(self::API."/gateway/providers/{$p->id}/settings", ['settings' => ['api_token' => 'secret-123']])->assertOk();

        $this->assertNotSame('secret-123', \DB::table('sms_provider_settings')->value('value')); // encrypted at rest
        $page = $this->getJson(self::API.'/gateway')->assertOk();
        $this->assertStringNotContainsString('secret-123', $page->getContent());
        $row = collect($page->json('providers'))->firstWhere('key', 'greenweb');
        $this->assertFalse($row['connected']);

        Http::fake(['api.greenweb.com.bd/*' => Http::response(['balance' => '512.50'])]);
        $this->postJson(self::API."/gateway/providers/{$p->id}/test")->assertOk();
        $this->assertTrue($p->fresh()->isConnected());
        $this->assertEqualsWithDelta(512.5, (float) $p->fresh()->balance, 0.001);
    }

    public function test_contact_form_fires_the_enabled_automation_with_consent_from_the_tick_box(): void
    {
        SmsAutomation::where('trigger', 'lead.created')->update(['enabled' => true]);
        $this->postJson('/api/v1/leads', ['source' => 'contact', 'name' => 'Nila', 'phone' => '01712345678', 'sms_consent' => true])->assertCreated();
        $this->postJson('/api/v1/leads', ['source' => 'contact', 'name' => 'Tuli', 'phone' => '01812345678'])->assertCreated();

        $this->assertSame('granted', SmsContact::where('phone', '+8801712345678')->value('consent_status'));
        $this->assertSame('unknown', SmsContact::where('phone', '+8801812345678')->value('consent_status'));
        $this->assertSame(2, SmsMessage::where('status', 'demo')->count()); // transactional: both get the receipt
        $this->assertStringContainsString('Hi Nila, thanks for contacting Asset Index', SmsMessage::orderBy('id')->value('body'));
    }

    public function test_reports_and_dashboard_keep_demo_apart_and_export_csv_and_xlsx(): void
    {
        $this->consented(2);
        Sanctum::actingAs($this->staff('super-admin'));
        $c = SmsCampaign::create(['name' => 'Demo run', 'type' => 'promotional', 'body' => 'Hi', 'audience' => ['mode' => 'all'], 'status' => 'approved', 'created_by' => auth()->id()]);
        (new StartCampaign($c->id))->handle();

        $dash = $this->getJson(self::API.'/dashboard')->assertOk();
        $dash->assertJsonPath('totals.demo', 2)->assertJsonPath('totals.sent', 0)->assertJsonPath('demo_mode', true);
        $this->assertSame(0.0, (float) $dash->json('money.spent_this_month'));

        $this->getJson(self::API.'/reports/campaign')->assertOk()->assertJsonPath('rows.0.demo', 2)->assertJsonPath('rows.0.sent', 0);
        $csv = $this->get(self::API.'/reports/campaign?format=csv')->assertOk()->streamedContent();
        $this->assertStringContainsString('Demo run', $csv);
        $this->get(self::API.'/reports/monthly?format=xlsx')->assertOk()
            ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        $this->getJson(self::API.'/reports/nonsense')->assertNotFound();
    }

    public function test_test_sms_goes_only_to_staff_phones(): void
    {
        $this->consented(1);
        $admin = $this->staff('super-admin', ['phone' => '01799999999']);
        Sanctum::actingAs($admin);
        $c = SmsCampaign::create(['name' => 'T', 'type' => 'promotional', 'body' => 'Hi {customer_name}', 'audience' => ['mode' => 'all'], 'status' => 'draft', 'created_by' => $admin->id]);

        $this->postJson(self::API."/campaigns/{$c->id}/test", ['phones' => ['01712345678']])->assertUnprocessable();
        $this->postJson(self::API."/campaigns/{$c->id}/test", ['phones' => ['+8801799999999']])->assertOk();
        $this->assertStringStartsWith('[TEST]', SmsMessage::where('is_test', true)->value('body'));
    }

    public function test_groups_target_only_their_members(): void
    {
        $this->consented(3);
        Sanctum::actingAs($this->staff('marketing-manager'));
        $gid = $this->postJson(self::API.'/groups', ['name' => 'Flat buyers'])->assertCreated()->json('id');
        $ids = SmsContact::orderBy('id')->limit(2)->pluck('id')->all();
        $this->postJson(self::API."/groups/{$gid}/members", ['action' => 'add', 'contact_ids' => $ids])->assertOk();
        $this->assertSame(2, SmsContactGroup::find($gid)->contacts()->count());

        $this->postJson(self::API.'/campaigns/estimate', ['body' => 'Hi', 'type' => 'promotional', 'audience' => ['mode' => 'groups', 'group_ids' => [$gid]]])
            ->assertOk()->assertJsonPath('recipients', 2);
    }
}
