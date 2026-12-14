<?php

namespace App\Http\Controllers\Api\V1\Admin\Sms;

use App\Http\Controllers\Controller;
use App\Models\Sms\SmsCampaign;
use App\Models\Sms\SmsContactGroup;
use App\Models\Sms\SmsExpense;
use App\Models\Sms\SmsMessage;
use App\Models\Sms\SmsProvider;
use App\Models\User;
use App\Sms\XlsxWriter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * SMS reports. Test messages are left out. Demo-mode messages are a column of
 * their own and never count as sent, delivered or spent.
 * ?format=csv or xlsx downloads the same rows.
 */
class SmsReportController extends Controller
{
    public const TYPES = ['campaign', 'employee', 'group', 'provider', 'daily', 'monthly', 'segments'];

    private const MESSAGE_COLUMNS = ['messages', 'sent', 'delivered', 'failed', 'pending', 'demo', 'segments', 'cost'];

    public function __invoke(Request $request, string $type)
    {
        abort_unless(in_array($type, self::TYPES, true), 404);
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'format' => ['nullable', 'in:json,csv,xlsx'],
        ]);
        $from = Carbon::parse($data['from'] ?? now()->subDays(29))->startOfDay();
        $to = Carbon::parse($data['to'] ?? now())->endOfDay();
        $user = $request->user();

        [$columns, $rows] = $this->{$type}($user, $from, $to);
        $rows = collect($rows)->values();

        $format = $data['format'] ?? 'json';
        $name = 'asset-index-sms-'.$type.'-'.$from->toDateString().'-to-'.$to->toDateString();
        if ($format === 'csv') {
            return response()->streamDownload(function () use ($columns, $rows) {
                $out = fopen('php://output', 'w');
                fwrite($out, "\xEF\xBB\xBF"); // so Excel reads Bangla as UTF-8
                fputcsv($out, $columns);
                foreach ($rows as $row) {
                    fputcsv($out, array_map([SmsContactController::class, 'csvSafe'], array_values($row)));
                }
                fclose($out);
            }, $name.'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
        }
        if ($format === 'xlsx') {
            $path = XlsxWriter::write($columns, $rows->map(fn ($r) => array_values($r)), ucfirst($type));

            return response()->download($path, $name.'.xlsx', [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ])->deleteFileAfterSend();
        }

        return [
            'type' => $type, 'from' => $from->toDateString(), 'to' => $to->toDateString(),
            'columns' => $columns, 'rows' => $rows,
        ];
    }

    private function campaign(User $user, Carbon $from, Carbon $to): array
    {
        $stats = $this->messageStats($user, $from, $to, 'campaign_id')->whereNotNull('campaign_id')->get()->keyBy('k');
        $names = SmsCampaign::whereIn('id', $stats->keys())->get(['id', 'name', 'type', 'status'])->keyBy('id');

        return [
            ['campaign', 'type', 'status', ...self::MESSAGE_COLUMNS],
            $stats->map(fn ($s, $id) => [
                'campaign' => $names[$id]->name ?? '#'.$id,
                'type' => $names[$id]->type ?? null,
                'status' => $names[$id]->status ?? null,
                ...$this->numbers($s),
            ]),
        ];
    }

    private function employee(User $user, Carbon $from, Carbon $to): array
    {
        $stats = $this->messageStats($user, $from, $to, 'created_by')->get()->keyBy('k');
        $names = User::whereIn('id', $stats->keys()->filter())->pluck('name', 'id');

        return [
            ['employee', ...self::MESSAGE_COLUMNS],
            $stats->map(fn ($s, $id) => [
                'employee' => $id ? ($names[$id] ?? '#'.$id) : 'Automatic (no staff member)',
                ...$this->numbers($s),
            ]),
        ];
    }

    private function group(User $user, Carbon $from, Carbon $to): array
    {
        $rows = SmsContactGroup::visibleTo($user)->orderBy('name')->get(['id', 'name'])->map(function (SmsContactGroup $g) use ($user, $from, $to) {
            $s = $this->messageStats($user, $from, $to, null)
                ->whereIn('contact_id', DB::table('sms_group_members')->where('group_id', $g->id)->select('contact_id'))
                ->first();

            return [
                'group' => $g->name,
                'members' => DB::table('sms_group_members')->where('group_id', $g->id)->count(),
                ...$this->numbers($s),
            ];
        });

        return [['group', 'members', ...self::MESSAGE_COLUMNS], $rows];
    }

    private function provider(User $user, Carbon $from, Carbon $to): array
    {
        $stats = $this->messageStats($user, $from, $to, 'provider_id')->get()->keyBy('k');
        $names = SmsProvider::whereIn('id', $stats->keys()->filter())->pluck('name', 'id');

        return [
            ['provider', ...self::MESSAGE_COLUMNS],
            $stats->map(fn ($s, $id) => ['provider' => $names[$id] ?? 'None', ...$this->numbers($s)]),
        ];
    }

    private function daily(User $user, Carbon $from, Carbon $to): array
    {
        return $this->expenses($user, $from, $to, "to_char(spent_on, 'YYYY-MM-DD')", 'date');
    }

    private function monthly(User $user, Carbon $from, Carbon $to): array
    {
        return $this->expenses($user, $from, $to, "to_char(spent_on, 'YYYY-MM')", 'month');
    }

    private function segments(User $user, Carbon $from, Carbon $to): array
    {
        $rows = $this->messages($user, $from, $to)->whereNotIn('status', ['demo', 'cancelled'])
            ->select('encoding', 'segments', DB::raw('count(*) as messages'), DB::raw('sum(cost) as cost'))
            ->groupBy('encoding', 'segments')->orderBy('encoding')->orderBy('segments')->get()
            ->map(fn ($r) => [
                'encoding' => $r->encoding === 'unicode' ? 'Unicode (Bangla)' : 'GSM (English)',
                'segments_per_message' => (int) $r->segments,
                'messages' => (int) $r->messages,
                'total_segments' => (int) $r->messages * (int) $r->segments,
                'cost' => $r->cost === null ? null : round((float) $r->cost, 2),
            ]);

        return [['encoding', 'segments_per_message', 'messages', 'total_segments', 'cost'], $rows];
    }

    private function expenses(User $user, Carbon $from, Carbon $to, string $period, string $label): array
    {
        $query = SmsExpense::query()->whereBetween('spent_on', [$from->toDateString(), $to->toDateString()]);
        SmsDashboardController::scoped($query, $user);
        $rows = $query->select(
            DB::raw("$period as period"),
            DB::raw('count(*) as messages'),
            DB::raw('sum(segments) as segments'),
            DB::raw('sum(amount) as amount'),
            DB::raw("sum(case when source = 'provider' then amount else 0 end) as provider_billed"),
            DB::raw("sum(case when source = 'rate' then amount else 0 end) as from_rate"),
        )->groupBy('period')->orderBy('period')->get()->map(fn ($r) => [
            $label => $r->period,
            'messages' => (int) $r->messages,
            'segments' => (int) $r->segments,
            'amount' => round((float) $r->amount, 2),
            // provider = the price the gateway reported; rate = our sender ID rate × segments
            'provider_billed' => round((float) $r->provider_billed, 2),
            'from_rate' => round((float) $r->from_rate, 2),
        ]);

        return [[$label, 'messages', 'segments', 'amount', 'provider_billed', 'from_rate'], $rows];
    }

    private function messages(User $user, Carbon $from, Carbon $to): Builder
    {
        return SmsDashboardController::scoped(
            SmsMessage::query()->where('is_test', false)->whereBetween('created_at', [$from, $to]),
            $user,
        );
    }

    private function messageStats(User $user, Carbon $from, Carbon $to, ?string $key): Builder
    {
        $query = $this->messages($user, $from, $to);
        $select = [
            DB::raw('count(*) as messages'),
            DB::raw("sum(case when status in ('sent','delivered') then 1 else 0 end) as sent"),
            DB::raw("sum(case when status = 'delivered' then 1 else 0 end) as delivered"),
            DB::raw("sum(case when status = 'failed' then 1 else 0 end) as failed"),
            DB::raw("sum(case when status in ('queued','sending') then 1 else 0 end) as pending"),
            DB::raw("sum(case when status = 'demo' then 1 else 0 end) as demo"),
            DB::raw("sum(case when status in ('sent','delivered') then segments else 0 end) as segments"),
            DB::raw('sum(cost) as cost'),
        ];
        if ($key) {
            $query->select($key.' as k', ...$select)->groupBy($key);
        } else {
            $query->select($select);
        }

        return $query;
    }

    private function numbers($s): array
    {
        return [
            'messages' => (int) ($s->messages ?? 0),
            'sent' => (int) ($s->sent ?? 0),
            'delivered' => (int) ($s->delivered ?? 0),
            'failed' => (int) ($s->failed ?? 0),
            'pending' => (int) ($s->pending ?? 0),
            'demo' => (int) ($s->demo ?? 0),
            'segments' => (int) ($s->segments ?? 0),
            'cost' => isset($s->cost) ? round((float) $s->cost, 2) : null,
        ];
    }
}
