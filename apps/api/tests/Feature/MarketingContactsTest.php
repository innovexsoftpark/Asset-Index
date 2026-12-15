<?php

namespace Tests\Feature;

use App\Models\Branch;
use App\Models\Contact;
use App\Models\Marketing\ContactActivity;
use App\Models\Marketing\EmailSuppression;
use App\Models\Role;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsMessage;
use App\Models\Sms\SmsSuppression;
use App\Models\User;
use App\Sms\Audience;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SmsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;
use ZipArchive;

class MarketingContactsTest extends TestCase
{
    use RefreshDatabase;

    private const API = '/api/v1/admin/marketing';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SmsSeeder::class]);
    }

    private function staff(string $role, array $attrs = []): User
    {
        $user = User::factory()->create(['role' => 'buyer'] + $attrs);
        $user->roles()->attach(Role::where('key', $role)->value('id'));

        return $user;
    }

    public function test_contacts_need_a_role_with_contact_access(): void
    {
        Sanctum::actingAs($this->staff('support'));
        $this->getJson(self::API.'/contacts')->assertForbidden();
        $this->getJson(self::API.'/overview')->assertForbidden();

        Sanctum::actingAs($this->staff('sales-executive'));
        $this->getJson(self::API.'/contacts')->assertOk();
        $this->postJson(self::API.'/contacts', ['phone' => '01712345678'])->assertForbidden();
    }

    public function test_one_list_holds_phone_only_email_only_and_both_and_sms_sees_only_phones(): void
    {
        Sanctum::actingAs($this->staff('marketing-manager'));
        $this->postJson(self::API.'/contacts', ['phone' => '01712345678', 'name' => 'Rahim'])->assertCreated();
        $this->postJson(self::API.'/contacts', ['email' => 'karim@example.com', 'name' => 'Karim'])->assertCreated();
        $this->postJson(self::API.'/contacts', ['phone' => '01812345678', 'email' => 'both@example.com'])->assertCreated()
            ->assertJsonPath('phone', '+8801812345678');
        $this->postJson(self::API.'/contacts', ['name' => 'Nobody'])->assertUnprocessable()->assertJsonValidationErrors('phone');

        $this->assertSame(3, Contact::count());
        $this->assertSame(2, SmsContact::count());
        $this->getJson(self::API.'/contacts?reach=email_only')->assertJsonPath('total', 1);
        $this->getJson(self::API.'/contacts?reach=both')->assertJsonPath('total', 1);
        $this->getJson('/api/v1/admin/sms/contacts')->assertOk()->assertJsonPath('total', 2);

        // An email-only contact is not reachable through the SMS routes.
        $emailOnly = Contact::whereNull('phone')->first();
        $this->getJson('/api/v1/admin/sms/contacts/'.$emailOnly->id)->assertNotFound();
        $this->assertSame(0, Audience::matching(['mode' => 'contacts', 'contact_ids' => [$emailOnly->id]])->count());
    }

    public function test_duplicate_phone_or_email_is_refused_with_the_existing_contact(): void
    {
        Sanctum::actingAs($this->staff('marketing-manager'));
        $first = $this->postJson(self::API.'/contacts', ['phone' => '01712345678', 'email' => 'Rahim@Example.com'])->json('id');

        $this->postJson(self::API.'/contacts', ['phone' => '+880 1712-345678'])->assertUnprocessable()
            ->assertJsonPath('errors.phone.0', "Contact #{$first} already has this number.");
        $this->postJson(self::API.'/contacts', ['email' => 'rahim@example.com'])->assertUnprocessable()
            ->assertJsonPath('errors.email.0', "Contact #{$first} already has this email address.");
    }

    public function test_consent_is_kept_per_channel_with_evidence_and_shows_on_the_timeline(): void
    {
        Sanctum::actingAs($this->staff('marketing-manager'));
        $id = $this->postJson(self::API.'/contacts', ['phone' => '01712345678', 'email' => 'a@example.com'])->json('id');

        $this->postJson(self::API."/contacts/{$id}/consent", ['channel' => 'email', 'action' => 'grant'])
            ->assertUnprocessable()->assertJsonValidationErrors('evidence');
        $this->postJson(self::API."/contacts/{$id}/consent", ['channel' => 'email', 'action' => 'grant', 'evidence' => 'Newsletter form 15 Dec'])
            ->assertOk()->assertJsonPath('email_consent_status', 'granted')->assertJsonPath('consent_status', 'unknown');

        $this->postJson(self::API."/contacts/{$id}/consent", ['channel' => 'sms', 'action' => 'revoke'])
            ->assertOk()->assertJsonPath('consent_status', 'revoked')->assertJsonPath('email_consent_status', 'granted');
        $this->assertTrue(SmsSuppression::where('phone', '+8801712345678')->exists());

        $this->postJson(self::API."/contacts/{$id}/consent", ['channel' => 'email', 'action' => 'revoke'])->assertOk();
        $this->assertTrue(EmailSuppression::has('A@example.com'));

        $timeline = collect($this->getJson(self::API."/contacts/{$id}")->assertOk()->json('timeline'))->pluck('text');
        $this->assertContains('Email consent given (staff)', $timeline);
        $this->assertContains('SMS consent withdrawn (staff)', $timeline);
        $this->assertContains('Email consent withdrawn (staff)', $timeline);

        $this->postJson(self::API."/contacts/{$id}/notes", ['text' => 'Called, wants a 3-bed flat in Uttara'])->assertCreated();
        $this->assertSame(1, ContactActivity::where('type', 'note')->count());
    }

    public function test_email_consent_needs_an_email_and_sms_consent_needs_a_phone(): void
    {
        Sanctum::actingAs($this->staff('marketing-manager'));
        $phoneOnly = $this->postJson(self::API.'/contacts', ['phone' => '01712345678'])->json('id');
        $emailOnly = $this->postJson(self::API.'/contacts', ['email' => 'e@example.com'])->json('id');

        $this->postJson(self::API."/contacts/{$phoneOnly}/consent", ['channel' => 'email', 'action' => 'grant', 'evidence' => 'x'])
            ->assertUnprocessable();
        $this->postJson(self::API."/contacts/{$emailOnly}/consent", ['channel' => 'sms', 'action' => 'grant', 'evidence' => 'x'])
            ->assertUnprocessable();
    }

    public function test_import_takes_phone_or_email_rows_joins_people_and_never_overwrites_a_no(): void
    {
        Sanctum::actingAs($this->staff('marketing-manager'));
        // Already known only by email; the import adds the phone to the same person.
        Contact::create(['email' => 'rahim@example.com', 'name' => 'Rahim']);
        // Said no to email before; the import must not turn that into a yes.
        Contact::create(['email' => 'no@example.com', 'email_consent_status' => 'revoked']);

        $csv = "Name,Mobile,Email,Tags\n"
            ."Rahim,01712345678,RAHIM@example.com,\"vip, uttara\"\n"
            ."Only mail,,only@example.com,\n"
            ."Again,,only@example.com,\n"
            ."Said no,,no@example.com,\n"
            ."Bad,0171,not-an-email,\n";
        $file = UploadedFile::fake()->createWithContent('contacts.csv', $csv);
        $report = $this->post(self::API.'/contacts/import', [
            'file' => $file, 'consent_channels' => ['email'], 'consent_basis' => 'Signed up at the Dhaka fair, 2026-12-10',
        ])->assertOk()->json();

        $this->assertSame(1, $report['created']);
        $this->assertSame(2, $report['updated']);
        $this->assertSame(1, $report['duplicates_in_file']);
        $this->assertSame(1, $report['invalid']);
        $this->assertSame(2, $report['consent_granted']['email']);
        $this->assertSame(0, $report['consent_granted']['sms']);

        $rahim = Contact::withEmail('rahim@example.com')->first();
        $this->assertSame('+8801712345678', $rahim->phone);
        $this->assertSame(['vip', 'uttara'], $rahim->tags);
        $this->assertSame('unknown', $rahim->consent_status);
        $this->assertSame('revoked', Contact::withEmail('no@example.com')->value('email_consent_status'));
        $this->assertSame(3, Contact::count());
    }

    public function test_import_needs_a_basis_to_record_consent(): void
    {
        Sanctum::actingAs($this->staff('marketing-manager'));
        $file = UploadedFile::fake()->createWithContent('c.csv', "Email\na@example.com\n");
        $this->post(self::API.'/contacts/import', ['file' => $file, 'consent_channels' => ['email']], ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors('consent_basis');
    }

    public function test_search_filters_and_branch_limits(): void
    {
        $dhaka = Branch::create(['name' => 'Dhaka', 'code' => 'DHK']);
        $ctg = Branch::create(['name' => 'Chattogram', 'code' => 'CTG']);
        Contact::create(['phone' => '+8801712345678', 'name' => 'Rahim', 'branch_id' => $dhaka->id, 'tags' => ['vip']]);
        Contact::create(['email' => 'karim@example.com', 'name' => 'Karim', 'branch_id' => $ctg->id, 'email_consent_status' => 'granted']);

        Sanctum::actingAs($this->staff('marketing-executive', ['branch_id' => $dhaka->id]));
        $this->getJson(self::API.'/contacts')->assertJsonPath('total', 1)->assertJsonPath('data.0.name', 'Rahim');
        $karim = Contact::where('name', 'Karim')->value('id');
        $this->getJson(self::API.'/contacts/'.$karim)->assertNotFound();

        Sanctum::actingAs($this->staff('marketing-manager'));
        $this->getJson(self::API.'/contacts?search=01712')->assertJsonPath('total', 1);
        $this->getJson(self::API.'/contacts?search=karim@')->assertJsonPath('total', 1);
        $this->getJson(self::API.'/contacts?tag=vip')->assertJsonPath('total', 1);
        $this->getJson(self::API.'/contacts?email_consent=granted')->assertJsonPath('data.0.name', 'Karim');
        $this->getJson(self::API.'/contacts/tags')->assertJsonPath('vip', 1);
    }

    public function test_duplicates_are_found_by_email_and_by_name_with_location(): void
    {
        Contact::create(['phone' => '+8801712345678', 'email' => 'same@example.com']);
        Contact::create(['phone' => '+8801812345678', 'email' => 'SAME@example.com']);
        Contact::create(['phone' => '+8801912345678', 'name' => 'Rahim Uddin', 'location' => 'Uttara']);
        Contact::create(['email' => 'r@example.com', 'name' => ' rahim uddin', 'location' => 'uttara']);
        Contact::create(['email' => 'x@example.com', 'name' => 'Rahim Uddin', 'location' => 'Mirpur']);

        Sanctum::actingAs($this->staff('marketing-manager'));
        $groups = collect($this->getJson(self::API.'/contacts/duplicates')->assertOk()->json());
        $this->assertSame(['email', 'name_and_location'], $groups->pluck('reason')->all());
        $this->assertSame([2, 2], $groups->pluck('total')->all());
    }

    public function test_export_csv_and_xlsx_keep_both_consents_and_defuse_formulas(): void
    {
        Contact::create(['phone' => '+8801712345678', 'name' => '=HYPERLINK("x")', 'email' => 'a@example.com', 'email_consent_status' => 'granted']);
        Sanctum::actingAs($this->staff('marketing-manager'));

        $csv = $this->get(self::API.'/contacts/export')->assertOk()->streamedContent();
        $this->assertStringContainsString('sms_consent', $csv);
        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->assertStringContainsString('granted', $csv);

        $res = $this->get(self::API.'/contacts/export?format=xlsx')->assertOk();
        $path = tempnam(sys_get_temp_dir(), 'x');
        file_put_contents($path, file_get_contents($res->baseResponse->getFile()->getPathname()));
        $zip = new ZipArchive;
        $this->assertTrue($zip->open($path));
        $this->assertStringContainsString('a@example.com', $zip->getFromName('xl/worksheets/sheet1.xml'));
    }

    public function test_overview_counts_real_records_and_reports_email_as_not_connected(): void
    {
        Contact::create(['phone' => '+8801712345678', 'consent_status' => 'granted', 'source_type' => 'import']);
        Contact::create(['email' => 'a@example.com', 'email_consent_status' => 'granted', 'source_type' => 'manual']);
        Contact::create(['phone' => '+8801812345678', 'email' => 'b@example.com', 'opted_out_at' => now(), 'consent_status' => 'revoked']);
        $c = SmsContact::first();
        foreach (['delivered', 'delivered', 'failed', 'demo'] as $status) {
            SmsMessage::create(['contact_id' => $c->id, 'phone' => $c->phone, 'body' => 'Hi', 'type' => 'promotional', 'status' => $status, 'segments' => 1, 'encoding' => 'gsm']);
        }
        SmsMessage::create(['contact_id' => $c->id, 'phone' => $c->phone, 'body' => 'Test', 'type' => 'promotional', 'status' => 'delivered', 'segments' => 1, 'encoding' => 'gsm', 'is_test' => true]);

        Sanctum::actingAs($this->staff('marketing-manager'));
        $o = $this->getJson(self::API.'/overview')->assertOk()->json();

        $this->assertSame(3, $o['totals']['contacts']);
        $this->assertSame(2, $o['totals']['with_phone']);
        $this->assertSame(2, $o['totals']['with_email']);
        $this->assertSame(1, $o['totals']['sms_consented']);
        $this->assertSame(1, $o['totals']['email_consented']);
        $this->assertSame(1, $o['totals']['sms_opted_out']);
        $this->assertSame(3, $o['totals']['new_this_month']);
        $this->assertSame(2, $o['sms']['sent']);
        $this->assertSame(1, $o['sms']['failed']);
        $this->assertSame(1, $o['sms']['demo']);
        $this->assertEquals(66.7, $o['sms']['delivery_rate']);
        $this->assertFalse($o['email']['connected']);
        $this->assertNull($o['email']['opens']);
        $this->assertCount(30, $o['growth']['daily']);
        $this->assertSame(3, array_sum(array_column($o['growth']['daily'], 'new')));
    }

    public function test_sms_side_adding_a_number_joins_an_email_only_contact_with_the_same_email(): void
    {
        $existing = Contact::create(['email' => 'rahim@example.com', 'name' => 'Rahim']);
        Sanctum::actingAs($this->staff('marketing-manager'));
        $this->postJson('/api/v1/admin/sms/contacts', ['phone' => '01712345678', 'email' => 'rahim@example.com'])->assertCreated()
            ->assertJsonPath('id', $existing->id);
        $this->assertSame(1, Contact::count());
    }
}
