<?php

namespace App\Http\Controllers\Api\V1\Admin\Marketing;

use App\Http\Controllers\Api\V1\Admin\Sms\SmsDashboardController;
use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\Marketing\ContactActivity;
use App\Models\Sms\SmsCampaign;
use App\Models\Sms\SmsMessage;
use App\Models\Sms\SmsProvider;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Figures for the marketing dashboard, all counted from our own records.
 *
 * Email sending is not connected yet, so every email engagement figure
 * (sent, opens, clicks, bounces) is reported as unavailable (null), never as
 * zero. SMS figures leave out test and demo-mode messages: nothing reached a
 * phone.
 */
class MarketingOverviewController extends Controller
{
    public function __invoke(Request $request)
    {
        $user = $request->user();
        $contacts = fn () => Contact::visibleTo($user);
        $month = now()->startOfMonth();

        $totals = [
            'contacts' => $contacts()->count(),
            'with_phone' => $contacts()->whereNotNull('phone')->count(),
            'with_email' => $contacts()->whereNotNull('email')->count(),
            'sms_consented' => $contacts()->whereNotNull('phone')->where('consent_status', 'granted')->whereNull('opted_out_at')->count(),
            'sms_opted_out' => $contacts()->whereNotNull('phone')->whereNotNull('opted_out_at')->count(),
            'email_consented' => $contacts()->whereNotNull('email')->where('email_consent_status', 'granted')->whereNull('email_opted_out_at')->count(),
            'email_opted_out' => $contacts()->whereNotNull('email')->whereNotNull('email_opted_out_at')->count(),
            'new_this_month' => $contacts()->where('created_at', '>=', $month)->count(),
            'new_last_month' => $contacts()->whereBetween('created_at', [$month->copy()->subMonth(), $month])->count(),
        ];

        // New contacts per day for 30 days, and per month for 12 months.
        $from = now()->subDays(29)->startOfDay();
        $perDay = $contacts()->where('created_at', '>=', $from)
            ->select(DB::raw("to_char(created_at, 'YYYY-MM-DD') as d"), DB::raw('count(*) as n'))->groupBy('d')->pluck('n', 'd');
        $daily = [];
        for ($d = $from->copy(); $d->lte(now()); $d->addDay()) {
            $daily[] = ['date' => $d->toDateString(), 'new' => (int) ($perDay[$d->toDateString()] ?? 0)];
        }
        $fromMonth = now()->subMonths(11)->startOfMonth();
        $perMonth = $contacts()->where('created_at', '>=', $fromMonth)
            ->select(DB::raw("to_char(created_at, 'YYYY-MM') as m"), DB::raw('count(*) as n'))->groupBy('m')->pluck('n', 'm');
        $monthly = [];
        for ($m = $fromMonth->copy(); $m->lte(now()); $m->addMonth()) {
            $monthly[] = ['month' => $m->format('Y-m'), 'new' => (int) ($perMonth[$m->format('Y-m')] ?? 0)];
        }

        $bySource = $contacts()->select(DB::raw("coalesce(source_type, 'unknown') as source"), DB::raw('count(*) as n'))
            ->groupBy('source')->orderByDesc('n')->pluck('n', 'source');
        $byCategory = $contacts()->select('category', DB::raw('count(*) as n'))->groupBy('category')->orderByDesc('n')->pluck('n', 'category');

        // SMS over the last 30 days, real messages only.
        $messages = fn () => SmsDashboardController::scoped(SmsMessage::query()->where('is_test', false), $user)->where('created_at', '>=', $from);
        $sms = $messages()->select('status', DB::raw('count(*) as n'))->groupBy('status')->pluck('n', 'status');
        $sent = (int) (($sms['sent'] ?? 0) + ($sms['delivered'] ?? 0));
        $delivered = (int) ($sms['delivered'] ?? 0);
        $failed = (int) ($sms['failed'] ?? 0);

        return [
            'totals' => $totals,
            'growth' => ['daily' => $daily, 'monthly' => $monthly],
            'by_source' => $bySource,
            'by_category' => $byCategory,
            'sms' => [
                'period_days' => 30,
                'sent' => $sent,
                'delivered' => $delivered,
                'failed' => $failed,
                'demo' => (int) ($sms['demo'] ?? 0),
                // Share of reported messages that arrived; null until delivery reports come in.
                'delivery_rate' => $delivered + $failed > 0 ? round($delivered / ($delivered + $failed) * 100, 1) : null,
                'active_campaigns' => SmsCampaign::visibleTo($user)->whereIn('status', ['sending', 'paused', 'scheduled'])->count(),
                'demo_mode' => SmsProvider::where('is_default', true)->value('key') === 'demo',
            ],
            'email' => [
                'connected' => false,
                'sent' => null, 'delivered' => null, 'opens' => null, 'clicks' => null, 'bounces' => null, 'unsubscribes' => null,
            ],
            'recent' => ContactActivity::whereIn('contact_id', $contacts()->select('id'))
                ->with('contact:id,name,phone,email', 'user:id,name')->latest('id')->limit(12)->get()
                ->map(fn ($a) => ['at' => $a->created_at, 'type' => $a->type, 'channel' => $a->channel, 'text' => $a->summary,
                    'contact' => $a->contact?->only(['id', 'name', 'phone', 'email']), 'by' => $a->user?->name]),
        ];
    }
}
