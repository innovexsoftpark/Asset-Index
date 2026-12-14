<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Models\Sms\SmsCampaign;
use App\Models\Sms\SmsContact;
use App\Models\Sms\SmsExpense;
use App\Models\Sms\SmsMessage;
use App\Models\Sms\SmsProvider;
use App\Models\Sms\SmsSuppression;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Figures for the SMS overview. Demo-mode messages are counted apart and are
 * never added to sent, delivered or cost: nothing reached a phone.
 * Money figures are shown only to users who may see reports.
 */
class SmsDashboardController extends Controller
{
    public function __invoke(Request $request)
    {
        $user = $request->user();
        $money = $user->hasPermission('sms.reports.view');
        $messages = fn () => self::scoped(SmsMessage::query()->where('is_test', false), $user);
        $today = now()->startOfDay();
        $month = now()->startOfMonth();

        $byStatus = $messages()->select('status', DB::raw('count(*) as n'))->groupBy('status')->pluck('n', 'status');
        $real = fn (string ...$s) => (int) collect($s)->sum(fn ($k) => $byStatus[$k] ?? 0);

        $contacts = SmsContact::visibleTo($user);
        $totals = [
            'contacts' => (clone $contacts)->count(),
            // Every stored number passed Bangladesh mobile validation on the way in;
            // numbers later reported as wrong are left out.
            'valid_numbers' => (clone $contacts)->whereNotIn('phone', SmsSuppression::where('reason', 'wrong_number')->select('phone'))->count(),
            'consented' => (clone $contacts)->where('consent_status', 'granted')->whereNull('opted_out_at')->count(),
            'opted_out' => (clone $contacts)->whereNotNull('opted_out_at')->count(),
            'sent' => $real('sent', 'delivered'),
            'delivered' => $real('delivered'),
            'failed' => $real('failed'),
            'pending' => $real('queued', 'sending'),
            'demo' => $real('demo'),
            'sent_today' => $messages()->whereIn('status', ['sent', 'delivered'])->where('sent_at', '>=', $today)->count(),
            'sent_this_month' => $messages()->whereIn('status', ['sent', 'delivered'])->where('sent_at', '>=', $month)->count(),
            'active_campaigns' => SmsCampaign::visibleTo($user)->whereIn('status', ['sending', 'paused'])->count(),
            'scheduled_campaigns' => SmsCampaign::visibleTo($user)->where('status', 'scheduled')->count(),
            'pending_approval' => SmsCampaign::visibleTo($user)->where('status', 'pending_approval')->count(),
        ];

        $from = now()->subDays(29)->startOfDay();
        $daily = $messages()->where('created_at', '>=', $from)
            ->select(DB::raw("to_char(created_at, 'YYYY-MM-DD') as day"), 'status', DB::raw('count(*) as n'))
            ->groupBy('day', 'status')->get()->groupBy('day');
        $days = [];
        for ($d = $from->copy(); $d->lte(now()); $d->addDay()) {
            $rows = $daily[$d->toDateString()] ?? collect();
            $n = fn (array $s) => (int) $rows->whereIn('status', $s)->sum('n');
            $days[] = [
                'date' => $d->toDateString(),
                'sent' => $n(['sent', 'delivered']),
                'delivered' => $n(['delivered']),
                'failed' => $n(['failed']),
                'demo' => $n(['demo']),
            ];
        }

        $delivered = $totals['delivered'];
        $reported = $delivered + $totals['failed'];

        $campaigns = SmsCampaign::visibleTo($user)->whereIn('status', ['sending', 'paused', 'completed'])
            ->latest('started_at')->limit(8)->get(['id', 'name', 'status', 'started_at'])
            ->map(function (SmsCampaign $c) {
                $s = SmsMessage::where('campaign_id', $c->id)->where('is_test', false)
                    ->select('status', DB::raw('count(*) as n'))->groupBy('status')->pluck('n', 'status');

                return [
                    'id' => $c->id, 'name' => $c->name, 'status' => $c->status,
                    'total' => (int) $s->sum(),
                    'sent' => (int) (($s['sent'] ?? 0) + ($s['delivered'] ?? 0)),
                    'delivered' => (int) ($s['delivered'] ?? 0),
                    'failed' => (int) ($s['failed'] ?? 0),
                    'demo' => (int) ($s['demo'] ?? 0),
                ];
            });

        $out = [
            'totals' => $totals,
            // Share of messages with a delivery report that were delivered. Null until reports arrive.
            'delivery_rate' => $reported > 0 ? round($delivered / $reported * 100, 1) : null,
            'daily' => $days,
            'campaigns' => $campaigns,
            'demo_mode' => SmsProvider::where('is_default', true)->value('key') === 'demo',
        ];

        if ($money) {
            $expenses = fn () => self::scoped(SmsExpense::query(), $user);
            $out['money'] = [
                'balance' => SmsProvider::where('is_active', true)->whereNotNull('balance')
                    ->get(['id', 'name', 'balance', 'balance_checked_at']),
                'spent_today' => (float) $expenses()->where('spent_on', now()->toDateString())->sum('amount'),
                'spent_this_month' => (float) $expenses()->where('spent_on', '>=', $month->toDateString())->sum('amount'),
                'monthly' => $expenses()->where('spent_on', '>=', now()->subMonths(11)->startOfMonth()->toDateString())
                    ->select(DB::raw("to_char(spent_on, 'YYYY-MM') as month"), DB::raw('sum(amount) as amount'), DB::raw('sum(segments) as segments'))
                    ->groupBy('month')->orderBy('month')->get()
                    ->map(fn ($r) => ['month' => $r->month, 'amount' => (float) $r->amount, 'segments' => (int) $r->segments]),
                // Messages sent with no known price: no expense could be recorded for them.
                'unpriced_messages' => $messages()->whereIn('status', ['sent', 'delivered'])->whereNull('cost')->count(),
            ];
        }

        return $out;
    }

    /** Limits rows to the user's branch unless they may see every branch. */
    public static function scoped(Builder $query, User $user): Builder
    {
        if ($user->branch_id && ! $user->hasPermission('sms.all-branches')) {
            $query->where($query->getModel()->getTable().'.branch_id', $user->branch_id);
        }

        return $query;
    }
}
