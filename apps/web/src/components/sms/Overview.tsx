"use client";

import {
  BASE,
  Badge,
  CARD,
  fmtNum,
  fmtTk,
  LoadError,
  Stat,
  Table,
  TD,
  TH,
  useGet,
  useLang,
  useT,
} from "./shared";

interface Day {
  date: string;
  sent: number;
  delivered: number;
  failed: number;
  demo: number;
}
interface Dashboard {
  totals: Record<string, number>;
  delivery_rate: number | null;
  daily: Day[];
  campaigns: {
    id: number;
    name: string;
    status: string;
    total: number;
    sent: number;
    delivered: number;
    failed: number;
    demo: number;
  }[];
  demo_mode: boolean;
  money?: {
    balance: { id: number; name: string; balance: string; balance_checked_at: string }[];
    spent_today: number;
    spent_this_month: number;
    monthly: { month: string; amount: number; segments: number }[];
    unpriced_messages: number;
  };
}

export function DemoBanner() {
  const t = useT();
  return (
    <div
      role="note"
      className="rounded-xl border border-violet-300 bg-violet-50 p-4 text-sm text-violet-950 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-100"
    >
      <p className="font-semibold">{t("Demo mode: nothing is really sent")}</p>
      <p className="mt-1">
        {t(
          "No SMS provider is connected and tested yet, so messages are marked \"demo\" and no money is spent. Add the provider's credentials under Gateway and costs, run the test, and make it the default.",
        )}
      </p>
    </div>
  );
}

export function Overview({
  token,
  canMoney,
}: {
  token: string;
  canMoney: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const { data, error } = useGet<Dashboard>(token, `${BASE}/dashboard`);
  if (error) return <LoadError error={error} />;
  if (!data) return <p className="text-subtle">{t("Loading…")}</p>;
  const n = (k: string) => fmtNum(data.totals[k] ?? 0, lang);
  const max = Math.max(1, ...data.daily.map((d) => d.sent + d.failed + d.demo));

  return (
    <div className="space-y-6">
      {data.demo_mode && <DemoBanner />}

      <section>
        <h2 className="text-sm font-semibold text-subtle">{t("Contacts")}</h2>
        <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={t("All contacts")} value={n("contacts")} />
          <Stat label={t("Valid numbers")} value={n("valid_numbers")} />
          <Stat
            label={t("Agreed to offers")}
            value={n("consented")}
            hint={t("Only these can get promotional SMS")}
          />
          <Stat label={t("Opted out")} value={n("opted_out")} />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-subtle">{t("Messages")}</h2>
        <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
          <Stat label={t("Sent")} value={n("sent")} />
          <Stat label={t("Delivered")} value={n("delivered")} />
          <Stat label={t("Failed")} value={n("failed")} />
          <Stat label={t("Waiting")} value={n("pending")} />
          <Stat
            label={t("Delivery rate")}
            value={
              data.delivery_rate === null
                ? "—"
                : `${fmtNum(data.delivery_rate, lang)}%`
            }
            hint={
              data.delivery_rate === null
                ? t("Shown once the provider sends delivery reports")
                : undefined
            }
          />
          <Stat
            label={t("Demo (not sent)")}
            value={n("demo")}
          />
          <Stat label={t("Sent today")} value={n("sent_today")} />
          <Stat label={t("Sent this month")} value={n("sent_this_month")} />
          <Stat label={t("Active campaigns")} value={n("active_campaigns")} />
          <Stat label={t("Scheduled campaigns")} value={n("scheduled_campaigns")} />
          <Stat label={t("Waiting for approval")} value={n("pending_approval")} />
        </div>
      </section>

      <section className={CARD}>
        <h2 className="font-semibold">{t("Last 30 days")}</h2>
        <div
          className="mt-4 flex h-40 items-end gap-[2px]"
          role="img"
          aria-label={t("Messages per day for the last 30 days")}
        >
          {data.daily.map((d) => {
            const total = d.sent + d.failed + d.demo;
            return (
              <div
                key={d.date}
                className="flex h-full flex-1 flex-col justify-end"
                title={`${d.date}: ${t("Sent")} ${d.sent}, ${t("Failed")} ${d.failed}, ${t("Demo")} ${d.demo}`}
              >
                {total > 0 && (
                  <div
                    className="flex flex-col overflow-hidden rounded-t-sm"
                    style={{ height: `${(total / max) * 100}%` }}
                  >
                    <span className="bg-red-500" style={{ flex: d.failed }} />
                    <span className="bg-violet-400" style={{ flex: d.demo }} />
                    <span className="bg-brand" style={{ flex: d.sent }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between text-xs text-subtle">
          <span>{data.daily[0]?.date}</span>
          <span>{data.daily.at(-1)?.date}</span>
        </div>
        <ul className="mt-3 flex flex-wrap gap-4 text-xs text-subtle">
          <li className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-brand" />
            {t("Sent")}
          </li>
          <li className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-violet-400" />
            {t("Demo")}
          </li>
          <li className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-red-500" />
            {t("Failed")}
          </li>
        </ul>
      </section>

      {canMoney && data.money && (
        <section>
          <h2 className="text-sm font-semibold text-subtle">{t("Money")}</h2>
          <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat
              label={t("Spent today")}
              value={fmtTk(data.money.spent_today, lang)}
            />
            <Stat
              label={t("Spent this month")}
              value={fmtTk(data.money.spent_this_month, lang)}
            />
            {data.money.balance.map((b) => (
              <Stat
                key={b.id}
                label={t("{name} balance", { name: b.name })}
                value={fmtTk(b.balance, lang)}
                hint={t("As the provider reported it")}
              />
            ))}
          </div>
          {data.money.unpriced_messages > 0 && (
            <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
              {t(
                "{n} sent messages have no known price, so no expense was recorded for them. Add the rates on the sender ID.",
                { n: data.money.unpriced_messages },
              )}
            </p>
          )}
        </section>
      )}

      <section>
        <h2 className="text-sm font-semibold text-subtle">
          {t("Recent campaigns")}
        </h2>
        <div className="mt-2">
          {data.campaigns.length === 0 ? (
            <p className="text-sm text-subtle">{t("No campaign has run yet.")}</p>
          ) : (
            <Table>
              <thead className="border-b border-line">
                <tr>
                  <th className={TH}>{t("Campaign")}</th>
                  <th className={TH}>{t("Status")}</th>
                  <th className={TH}>{t("Recipients")}</th>
                  <th className={TH}>{t("Sent")}</th>
                  <th className={TH}>{t("Delivered")}</th>
                  <th className={TH}>{t("Failed")}</th>
                  <th className={TH}>{t("Demo")}</th>
                </tr>
              </thead>
              <tbody>
                {data.campaigns.map((c) => (
                  <tr key={c.id} className="border-b border-line last:border-0">
                    <td className={TD}>{c.name}</td>
                    <td className={TD}>
                      <Badge status={c.status} />
                    </td>
                    <td className={TD}>{fmtNum(c.total, lang)}</td>
                    <td className={TD}>{fmtNum(c.sent, lang)}</td>
                    <td className={TD}>{fmtNum(c.delivered, lang)}</td>
                    <td className={TD}>{fmtNum(c.failed, lang)}</td>
                    <td className={TD}>{fmtNum(c.demo, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </section>
    </div>
  );
}
