<?php

namespace Tests\Feature;

use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsSenderId;
use App\Models\Sms\SmsSuppression;
use App\Sms\Audience;
use App\Sms\ContactBook;
use App\Sms\Estimator;
use App\Sms\PhoneNumber;
use App\Sms\SegmentCounter;
use App\Sms\TemplateRenderer;
use App\Sms\XlsxWriter;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SmsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use ZipArchive;

class SmsServicesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RolesAndPermissionsSeeder::class, SmsSeeder::class]);
    }

    public function test_numbers_are_normalised_to_plus_880_without_doubling_the_country_code(): void
    {
        foreach (['01712345678', '1712345678', '+8801712345678', '8801712345678', '008801712345678',
            '+880 1712-345678', '(017) 1234 5678', '০১৭১২৩৪৫৬৭৮'] as $raw) {
            $this->assertSame('+8801712345678', PhoneNumber::normalize($raw), $raw);
        }
        foreach (['01212345678', '0171234567', '017123456789', '+919876543210', '', 'abc', '+88001712345678'] as $raw) {
            $this->assertNull(PhoneNumber::normalize($raw), $raw);
        }
    }

    public function test_segments_follow_gsm_extended_and_unicode_rules(): void
    {
        $this->assertSame(['gsm', 1], $this->seg(str_repeat('a', 160)));
        $this->assertSame(['gsm', 2], $this->seg(str_repeat('a', 161)));
        $this->assertSame(['gsm', 2], $this->seg(str_repeat('a', 306)));
        $this->assertSame(['gsm', 3], $this->seg(str_repeat('a', 307)));
        // € and [ ] take two GSM units each.
        $this->assertSame(['gsm', 1], $this->seg(str_repeat('a', 158).'€'));
        $this->assertSame(['gsm', 2], $this->seg(str_repeat('a', 159).'€'));
        $this->assertSame(160, SegmentCounter::count(str_repeat('a', 158).'[')['units']);
        // Bangla switches the whole message to Unicode: 70 / 67 per segment.
        $this->assertSame(['unicode', 1], $this->seg(str_repeat('ক', 70)));
        $this->assertSame(['unicode', 2], $this->seg(str_repeat('ক', 71)));
        $this->assertSame(['unicode', 3], $this->seg(str_repeat('ক', 135)));
        // An emoji is two UTF-16 units.
        $this->assertSame(['unicode', 2], $this->seg(str_repeat('a', 69).'😀'));
        $this->assertSame(0, SegmentCounter::count('')['segments']);
    }

    public function test_placeholders_render_and_unknown_ones_are_reported(): void
    {
        $contact = new SmsContact(['name' => 'Rahim Uddin', 'phone' => '+8801712345678']);
        $text = TemplateRenderer::render('Hi {customer_name}, from {company_name}. Call {contact_number}', $contact);
        $this->assertSame('Hi Rahim Uddin, from Asset Index. Call '.config('sms.contact_number'), $text);
        $this->assertSame(['favourite_colour'], TemplateRenderer::unknown('Hi {customer_name} {favourite_colour}'));
        $this->assertSame('Due 10 AM', TemplateRenderer::render('Due {follow_up_time}', $contact, null, ['follow_up_time' => '10 AM']));
    }

    public function test_promotional_audience_needs_consent_and_skips_suppressed_numbers(): void
    {
        $book = app(ContactBook::class);
        $yes = SmsContact::create(['phone' => '+8801711111111', 'consent_status' => 'granted']);
        SmsContact::create(['phone' => '+8801722222222']); // consent unknown
        $stopped = SmsContact::create(['phone' => '+8801733333333', 'consent_status' => 'granted']);
        SmsSuppression::create(['phone' => $stopped->phone, 'reason' => 'complaint']);
        $revoked = SmsContact::create(['phone' => '+8801744444444', 'consent_status' => 'granted']);
        $book->revoke($revoked, 'staff', 'asked on the phone');

        $this->assertSame([$yes->id], Audience::eligible(['mode' => 'all'], 'promotional')->pluck('id')->all());
        // Transactional SMS may go to unknown consent, but never to revoked or suppressed numbers.
        $this->assertSame(2, Audience::eligible(['mode' => 'all'], 'transactional')->count());
        $this->assertSame(['matched' => 4, 'eligible' => 1, 'suppressed' => 2, 'no_consent' => 1],
            Audience::breakdown(['mode' => 'all'], 'promotional'));
        $this->assertTrue($book->isSuppressed($revoked->phone));
    }

    public function test_estimate_counts_segments_per_rendered_message_and_prices_by_encoding(): void
    {
        SmsContact::create(['phone' => '+8801711111111', 'name' => 'Al', 'consent_status' => 'granted']);
        SmsContact::create(['phone' => '+8801722222222', 'name' => 'রহিম', 'consent_status' => 'granted']);
        $sender = new SmsSenderId(['rate_gsm' => 0.25, 'rate_unicode' => 0.5]);

        $e = Estimator::estimate(Audience::eligible(['mode' => 'all'], 'promotional'), 'Hello {customer_name}', null, $sender, false);
        $this->assertSame(2, $e['recipients']);
        $this->assertSame(1, $e['gsm_segments']); // "Hello Al"
        $this->assertSame(1, $e['unicode_segments']); // the Bangla name makes that one Unicode
        $this->assertEqualsWithDelta(0.75, $e['cost'], 0.0001);

        $noRate = Estimator::estimate(Audience::eligible(['mode' => 'all'], 'promotional'), 'Hello', null, new SmsSenderId, false);
        $this->assertNull($noRate['cost']); // never a guessed price
    }

    public function test_xlsx_writer_makes_a_readable_workbook(): void
    {
        $path = XlsxWriter::write(['name', 'cost'], [['রহিম & Co', 1.5], ['<b>', null]]);
        $zip = new ZipArchive;
        $this->assertTrue($zip->open($path) === true);
        $sheet = $zip->getFromName('xl/worksheets/sheet1.xml');
        $this->assertNotFalse(simplexml_load_string($sheet));
        $this->assertStringContainsString('রহিম &amp; Co', $sheet);
        $this->assertStringContainsString('<v>1.5</v>', $sheet);
        $zip->close();
        unlink($path);
    }

    private function seg(string $text): array
    {
        $c = SegmentCounter::count($text);

        return [$c['encoding'], $c['segments']];
    }
}
