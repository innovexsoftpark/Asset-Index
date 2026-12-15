<?php

namespace Database\Seeders;

use App\Models\Sms\SmsAutomation;
use App\Models\Sms\SmsProvider;
use App\Models\Sms\SmsTemplate;
use App\Sms\Automations;
use Illuminate\Database\Seeder;

/**
 * Starting rows for the SMS module. Safe to run again: it never changes
 * what an admin has already edited.
 *
 * - The demo gateway is active so every screen works before real credentials exist.
 * - Real providers start switched off, with no credentials and no rates.
 * - Every automation starts switched off.
 * - Starter templates are drafts until someone with sms.templates.approve approves them.
 */
class SmsSeeder extends Seeder
{
    public function run(): void
    {
        $demo = SmsProvider::firstOrCreate(['key' => 'demo'], ['name' => 'Demo mode (nothing is sent)', 'is_active' => true, 'priority' => 99]);
        if (! SmsProvider::where('is_default', true)->exists()) {
            $demo->update(['is_default' => true]);
        }
        SmsProvider::firstOrCreate(['key' => 'ssl_wireless'], ['name' => 'SSL Wireless', 'is_active' => false, 'priority' => 1]);
        SmsProvider::firstOrCreate(['key' => 'greenweb'], ['name' => 'GreenWeb', 'is_active' => false, 'priority' => 2]);

        foreach (Automations::TRIGGERS as $trigger => [$name, $type, $available, $body]) {
            SmsAutomation::firstOrCreate(['trigger' => $trigger], [
                'name' => $name, 'type' => $type, 'available' => $available, 'enabled' => false, 'body' => $body,
                'delay_minutes' => 0,
            ]);
        }

        $templates = [
            ['Welcome', 'welcome', 'transactional', 'Welcome to {company_name}, {customer_name}! Call us any time on {contact_number}.'],
            ['Property enquiry received', 'property_inquiry', 'transactional', 'Hi {customer_name}, we got your enquiry about {property_id} in {property_location}. We will call you soon. {company_name}'],
            ['Car enquiry received', 'car_inquiry', 'transactional', 'Hi {customer_name}, we got your enquiry about the {car_model} ({property_id}). We will call you soon. {company_name}'],
            ['Site visit reminder', 'site_visit_reminder', 'transactional', 'Reminder: your visit for {property_id} at {property_location}. Questions: {contact_number}. {company_name}'],
            ['Follow-up', 'follow_up', 'transactional', 'Hi {customer_name}, {agent_name} from {company_name} here. Is a good time to talk about your search? {contact_number}'],
            ['New property', 'new_property', 'promotional', 'New on {company_name}: {property_id} in {property_location}, {property_price}. Call {contact_number}. To stop offers, tell us on {contact_number}'],
            ['প্রপার্টি জিজ্ঞাসা', 'property_inquiry', 'transactional', '{customer_name}, {property_id} নিয়ে আপনার জিজ্ঞাসা পেয়েছি। আমরা শীঘ্রই কল করব। {company_name}'],
        ];
        foreach ($templates as [$name, $category, $type, $body]) {
            SmsTemplate::firstOrCreate(['name' => $name], ['category' => $category, 'type' => $type, 'body' => $body, 'status' => 'draft']);
        }
    }
}
