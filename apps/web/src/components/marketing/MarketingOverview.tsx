"use client";

import { useState } from "react";
import { DemoBanner } from "../sms/Overview";
import {
  BTN2,
  CARD,
  fmtDate,
  fmtNum,
  humanize,
  LoadError,
  Stat,
  useGet,
  useLang,
  useT,
} from "../sms/shared";
import { MBASE, activityText } from "./api";

interface Overview {
  totals: Record<string, number>;
  growth: {
    daily: { date: string; new: number }[];
    monthly: { month: string; new: number }[];
  };
  by_source: Record<string, number>;
  by_category: Record<string, number>;
  sms: {
    period_days: number;
    sent: number;
    delivered: number;
    failed: number;
    demo: number;
    delivery_rate: number | null;
    active_campaigns: number;
    demo_mode: boolean;
  };
  email: {
    connected: boolean;
    sent: number | null;
    delivered: number | null;
    opens: number | null;
    clicks: number | null;
    bounces: number | null;
    unsubscribes: number | null;
  };
  recent: {
    at: string;
    type: string;
    channel: "sms" | "email" | null;
    text: string;
    contact: { id: number; name: string | null; phone: string | null; email: string | null } | null;
    by: string | null;
  }[];
}

/**
 * Marketing dashboard. Every number is counted from our own records.
 * Email is not connected yet, so its figures show "—" (unavailable),
 * never 0, and SMS figures leave out demo and test messages.
 */
export function MarketingOverview({
  token,
  canContacts,
  onContacts,
}: {
  token: string;
  canContacts: boolean;
  onContacts: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [span, setSpan] = useState<"daily" | "monthly">("daily");
  const { data, error } = useGet<Overview>(token, `${MBASE}/overview`);
  if (error) return <LoadError error={error} />;
  if (!data) return <p className="text-subtle">{t("Loading…")}</p>;

  const n = (k: string) => fmtNum(data.totals[k] ?? 0, lang);
  const dash = (v: number | null) => (v === null ? "—" : fmtNum(v, lang));
  const bars =
    span === "daily"
      ? data.growth.daily.map((d) => ({ key: d.date, label: d.date, value: d.new }))
      : data.growth.monthly.map((m) => ({ key: m.month, label: m.month, value: m.new }));
  const max = Math.max(1, ...bars.map((b) => b.value));
  const totalNew = bars.reduce((s, b) => s + b.value, 0);

  return (
    <div className="space-y-6">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-subtle">{t("Contacts")}</h2>
          {canContacts && (
            <button className={BTN2} onClick={onContacts}>
              {t("Open the contact list")}
            </button>
          )}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label={t("All contacts")} value={n("contacts")} />
          <Stat label={t("With a phone number")} value={n("with_phone")} />
          <Stat label={t("With an email address")} value={n("with_email")} />
          <Stat
            label={t("New this month")}
            value={n("new_this_month")}
            hint={t("Last month: {n}", { n: data.totals.new_last_month ?? 0 })}
          />
          <Stat
            label={t("Agreed to SMS offers")}
            value={n("sms_consented")}
            hint={t("Only these can get promotional SMS")}
          />
          <Stat label={t("Opted out of SMS")} value={n("sms_opted_out")} />
          <Stat
            label={t("Agreed to email offers")}
            value={n("email_consented")}
            hint={t("Only these can get promotional email")}
          />
          <Stat label={t("Opted out of email")} value={n("email_opted_out")} />
        </div>
      </section>

      <section className={CARD}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">
            {t("New contacts")} ·{" "}
            <span className="font-normal text-subtle">
              {t("{n} in this period", { n: totalNew })}
            </span>
          </h2>
          <div
            role="group"
            aria-label={t("Period")}
            className="inline-flex rounded-lg border border-line p-0.5 text-sm"
          >
            {(
              [
                ["daily", "Last 30 days"],
                ["monthly", "Last 12 months"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                aria-pressed={span === k}
                onClick={() => setSpan(k)}
                className={`rounded-md px-3 py-1 ${span === k ? "bg-brand text-on-brand" : ""}`}
              >
                {t(label)}
              </button>
            ))}
          </div>
        </div>
        <div
          className="mt-4 flex h-40 items-end gap-[2px]"
          role="img"
          aria-label={t("New contacts per period")}
        >
          {bars.map((b) => (
            <div
              key={b.key}
              className="flex h-full flex-1 flex-col justify-end"
              title={`${b.label}: ${b.value}`}
            >
              {b.value > 0 && (
                <div
                  className="rounded-t-sm bg-brand"
                  style={{ height: `${(b.value / max) * 100}%` }}
                />
              )}
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-subtle">
          <span>{bars[0]?.label}</span>
          <span>{bars.at(-1)?.label}</span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Breakdown title={t("Where contacts came from")} rows={data.by_source} />
        <Breakdown title={t("Contact type")} rows={data.by_category} />
      </div>

      <section>
        <h2 className="text-sm font-semibold text-subtle">
          {t("SMS · last {n} days", { n: data.sms.period_days })}
        </h2>
        {data.sms.demo_mode && (
          <div className="mt-2">
            <DemoBanner />
          </div>
        )}
        <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <Stat label={t("Sent")} value={fmtNum(data.sms.sent, lang)} />
          <Stat label={t("Delivered")} value={fmtNum(data.sms.delivered, lang)} />
          <Stat label={t("Failed")} value={fmtNum(data.sms.failed, lang)} />
          <Stat
            label={t("Delivery rate")}
            value={
              data.sms.delivery_rate === null
                ? "—"
                : `${fmtNum(data.sms.delivery_rate, lang)}%`
            }
            hint={
              data.sms.delivery_rate === null
                ? t("Shown once the provider sends delivery reports")
                : undefined
            }
          />
          <Stat label={t("Demo (not sent)")} value={fmtNum(data.sms.demo, lang)} />
          <Stat
            label={t("Active campaigns")}
            value={fmtNum(data.sms.active_campaigns, lang)}
          />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-subtle">{t("Email")}</h2>
        {!data.email.connected && (
          <div
            role="note"
            className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
          >
            <p className="font-semibold">{t("Email sending is not connected yet")}</p>
            <p className="mt-1">
              {t(
                "No email provider is set up, so no email has been sent and there is nothing to measure. These figures show \"—\" (not available), not zero. They will fill in from the provider's own reports once one is connected and tested.",
              )}
            </p>
          </div>
        )}
        <div className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <Stat label={t("Sent")} value={dash(data.email.sent)} />
          <Stat label={t("Delivered")} value={dash(data.email.delivered)} />
          <Stat
            label={t("Opens")}
            value={dash(data.email.opens)}
            hint={t("Estimated: many mail apps hide or fake opens")}
          />
          <Stat label={t("Clicks")} value={dash(data.email.clicks)} />
          <Stat label={t("Bounces")} value={dash(data.email.bounces)} />
          <Stat label={t("Unsubscribes")} value={dash(data.email.unsubscribes)} />
        </div>
      </section>

      <section className={CARD}>
        <h2 className="font-semibold">{t("Recent contact activity")}</h2>
        {data.recent.length === 0 ? (
          <p className="mt-2 text-sm text-subtle">{t("Nothing yet.")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {data.recent.map((r, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
                <span className="text-xs text-subtle tabular-nums">
                  {fmtDate(r.at, lang)}
                </span>
                <span className="font-medium">
                  {r.contact?.name || r.contact?.phone || r.contact?.email || "—"}
                </span>
                <span>{r.type === "note" ? r.text : activityText(r.text, t)}</span>
                {r.by && (
                  <span className="text-xs text-subtle">
                    {t("by {name}", { name: r.by })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Breakdown({ title, rows }: { title: string; rows: Record<string, number> }) {
  const t = useT();
  const lang = useLang();
  const entries = Object.entries(rows);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <section className={CARD}>
      <h2 className="font-semibold">{title}</h2>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-subtle">{t("Nothing yet.")}</p>
      ) : (
        <ul className="mt-3 space-y-2 text-sm">
          {entries.map(([k, v]) => (
            <li key={k}>
              <div className="flex justify-between gap-2">
                <span>{t(humanize(k))}</span>
                <span className="tabular-nums text-subtle">{fmtNum(v, lang)}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-muted">
                <div
                  className="h-1.5 rounded-full bg-brand"
                  style={{ width: `${(v / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
