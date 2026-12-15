<?php

namespace App\Sms;

use App\Models\Listing;
use App\Models\Sms\SmsAutomation;
use App\Models\Sms\SmsAutomationLog;
use App\Models\Sms\SmsContact;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Automatic SMS when something happens on the site.
 *
 * Every trigger is off until an admin switches it on and gives it text.
 * Triggers for features that do not exist yet (bookings, payments, listing
 * expiry) are listed with available = false and cannot be switched on.
 * A failure here never breaks the form or page that fired the trigger.
 */
class Automations
{
    /** trigger => [name, type, available, starter text] */
    public const TRIGGERS = [
        'user.registered' => ['Welcome SMS after sign-up', 'transactional', true,
            'Welcome to {company_name}, {customer_name}! Your account is ready. Help: {contact_number}'],
        'agent.registered' => ['Agent sign-up confirmation', 'transactional', true,
            'Hi {customer_name}, your agent account at {company_name} is ready. You can now post listings. Help: {contact_number}'],
        'inquiry.created' => ['Property or car enquiry received', 'transactional', true,
            'Hi {customer_name}, we got your enquiry about {property_id}. The seller or our team will call you soon. {company_name}'],
        'lead.created' => ['Contact form received', 'transactional', true,
            'Hi {customer_name}, thanks for contacting {company_name}. We will call you soon. Phone: {contact_number}'],
        'home_loan.created' => ['Home loan request received', 'transactional', true,
            'Hi {customer_name}, we got your home loan request. Our team will call you to talk it through. {company_name}'],
        'visit.reminder' => ['Site visit reminder (day before)', 'transactional', true,
            'Reminder: your visit for {property_id} at {property_location} is on {visit_time}. Questions: {contact_number}'],
        'follow_up.reminder' => ['Follow-up reminder to the assigned staff member', 'transactional', true,
            'Follow-up due {follow_up_time}: {customer_name} ({customer_phone}). Asset Index CRM'],
        'listing.status_changed' => ['Ad approved or rejected (to the seller)', 'transactional', true,
            'Hi {customer_name}, your ad {property_id} is now {listing_status} on {company_name}.'],
        'listing.new_match' => ['New listing for interested buyers (consented only)', 'promotional', true,
            'New on {company_name}: {property_id} in {property_location}, {property_price}. Call {contact_number}. To stop offers, tell us on {contact_number}'],
        'booking.confirmed' => ['Booking confirmation', 'transactional', false, null],
        'payment.confirmed' => ['Payment confirmation', 'transactional', false, null],
        'listing.expiring' => ['Listing expiry warning', 'transactional', false, null],
    ];

    public function __construct(private SmsSender $sender, private ContactBook $book) {}

    /**
     * @param  array{phone?: string|null, name?: string|null, email?: string|null, consent?: bool|null, ip?: string|null,
     *               listing?: Listing|null, contact_fields?: array, extra?: array}  $data
     */
    public function fire(string $trigger, ?Model $subject, array $data, ?string $subjectKey = null): void
    {
        try {
            $contact = null;
            if (! empty($data['phone'])) {
                [$contact] = $this->book->upsert([
                    'phone' => $data['phone'], 'name' => $data['name'] ?? null, 'email' => $data['email'] ?? null,
                    'source_type' => $subject ? class_basename($subject) : null, 'source_id' => $subject?->getKey(),
                    ...($data['contact_fields'] ?? []),
                ]);
                if ($contact && ($data['consent'] ?? null) === true && $contact->consent_status !== 'granted') {
                    $this->book->grant($contact, 'form', 'Ticked the SMS offers box on '.($subject ? class_basename($subject) : 'a form'), null, $data['ip'] ?? null);
                }
            }

            $automation = SmsAutomation::with('template')->where('trigger', $trigger)->first();
            if (! $automation || ! $automation->enabled || ! $automation->available || ! $contact) {
                return;
            }

            $type = $subject ? class_basename($subject) : 'none';
            $key = $subjectKey ?? (string) $subject?->getKey();
            $log = SmsAutomationLog::firstOrCreate(
                ['automation_id' => $automation->id, 'subject_type' => $type, 'subject_id' => crc32($key)],
                ['result' => 'pending'],
            );
            if (! $log->wasRecentlyCreated) {
                return; // already handled once for this record
            }

            $text = $automation->text();
            if (blank($text)) {
                $log->update(['result' => 'skipped', 'reason' => 'No text set for this automation.']);

                return;
            }

            $body = TemplateRenderer::render($text, $contact, $data['listing'] ?? null, $data['extra'] ?? []);
            try {
                $message = $this->sender->queue($contact->phone, $body, $automation->type, [
                    'contact' => $contact, 'automation_id' => $automation->id, 'delay_minutes' => $automation->delay_minutes,
                    'idempotency_key' => "a{$automation->id}-{$type}-{$key}",
                ]);
                $log->update(['result' => 'queued', 'message_id' => $message->id]);
            } catch (ValidationException $e) {
                $log->update(['result' => 'skipped', 'reason' => substr(collect($e->errors())->flatten()->first(), 0, 250)]);
            }
        } catch (Throwable $e) {
            Log::error('SMS automation failed', ['trigger' => $trigger, 'error' => $e->getMessage()]);
        }
    }

    /** New published listing: tell consented contacts interested in this kind of asset in this area. */
    public function newListing(Listing $listing): void
    {
        try {
            $automation = SmsAutomation::with('template')->where('trigger', 'listing.new_match')->first();
            if (! $automation?->enabled || blank($automation->text())) {
                return;
            }
            $listing->loadMissing('location', 'property');
            $interest = $listing->vertical === Listing::VERTICAL_CAR ? 'car' : ($listing->property?->type ?? null);
            $max = (int) ($automation->config['max_per_listing'] ?? 500);

            $q = Audience::applyEligibility(SmsContact::query(), 'promotional')
                ->when($interest, fn ($w) => $w->where('interest', $interest))
                ->when($listing->location, fn ($w) => $w->where(fn ($x) => $x->whereNull('location')
                    ->orWhere('location', 'ilike', '%'.$listing->location->name.'%')))
                ->where(fn ($w) => $w->whereNull('budget_max')->orWhere('budget_max', '>=', (int) $listing->price))
                ->limit($max);

            foreach ($q->get() as $contact) {
                $this->fire('listing.new_match', $listing, ['phone' => $contact->phone, 'listing' => $listing], $listing->id.'-'.$contact->id);
            }
        } catch (Throwable $e) {
            Log::error('SMS new-listing alert failed', ['listing' => $listing->id, 'error' => $e->getMessage()]);
        }
    }
}
