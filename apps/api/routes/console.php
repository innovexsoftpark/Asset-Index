<?php

use App\Jobs\StartCampaign;
use App\Models\HomeLoanRequest;
use App\Models\Inquiry;
use App\Models\Lead;
use App\Models\Sms\SmsCampaign;
use App\Models\User;
use App\Sms\Automations;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
 * SMS module. The scheduler must run every minute on the server
 * (cron: * * * * * php artisan schedule:run) together with a queue worker.
 */
/*
 * Make an existing account an admin, e.g. the owner's own account after the
 * first deploy:  php artisan user:make-admin owner@example.com
 * The person must register on the website first.
 */
Artisan::command('user:make-admin {email}', function (string $email) {
    $user = User::where('email', strtolower(trim($email)))->first();
    if (! $user) {
        $this->error('No account with that email. Register on the website first.');

        return 1;
    }
    $user->update(['role' => User::ROLE_ADMIN]);
    $this->info("{$user->email} is now an admin.");

    return 0;
})->purpose('Give an existing account full admin access');

Artisan::command('sms:start-scheduled', function () {
    $due = SmsCampaign::where('status', 'scheduled')->where('scheduled_at', '<=', now())->pluck('id');
    foreach ($due as $id) {
        StartCampaign::dispatch($id);
    }
    $this->info("Started {$due->count()} scheduled campaign(s).");
})->purpose('Start SMS campaigns whose scheduled time has come');

Artisan::command('sms:reminders', function (Automations $automations) {
    $visits = 0;
    $followUps = 0;

    // Visit reminders: visits booked for the next 24 hours, one SMS per visit time.
    Inquiry::with('listing')->whereBetween('preferred_visit_at', [now(), now()->addDay()])
        ->whereNotNull('phone')->each(function ($inquiry) use ($automations, &$visits) {
            $automations->fire('visit.reminder', $inquiry, [
                'phone' => $inquiry->phone, 'name' => $inquiry->name, 'listing' => $inquiry->listing,
                'extra' => ['visit_time' => $inquiry->preferred_visit_at->timezone('Asia/Dhaka')->format('j M, g:i A')],
            ], $inquiry->id.'-'.$inquiry->preferred_visit_at->timestamp);
            $visits++;
        });

    // Follow-up reminders to the staff member a record is assigned to, due in the next hour.
    foreach ([Lead::class, Inquiry::class, HomeLoanRequest::class] as $model) {
        $model::query()->whereNotNull('assigned_to')->whereBetween('follow_up_at', [now(), now()->addHour()])
            ->each(function ($record) use ($automations, &$followUps) {
                $staff = User::find($record->assigned_to);
                if (! $staff?->phone) {
                    return;
                }
                $automations->fire('follow_up.reminder', $record, [
                    'phone' => $staff->phone, 'name' => $staff->name, 'contact_fields' => ['category' => 'employee'],
                    'extra' => [
                        'customer_name' => $record->name, 'customer_phone' => $record->phone,
                        'follow_up_time' => $record->follow_up_at->timezone('Asia/Dhaka')->format('j M, g:i A'),
                    ],
                ], $record->id.'-'.$record->follow_up_at->timestamp);
                $followUps++;
            });
    }

    $this->info("Checked {$visits} visit(s) and {$followUps} follow-up(s).");
})->purpose('Send SMS visit and follow-up reminders that are due');

Schedule::command('sms:start-scheduled')->everyMinute()->withoutOverlapping();
Schedule::command('sms:reminders')->everyFifteenMinutes()->withoutOverlapping();
