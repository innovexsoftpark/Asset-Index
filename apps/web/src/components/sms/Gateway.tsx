"use client";

// SMS providers: credentials (write-only), connection test, default and order,
// sender IDs with their verified rates, balance records and webhook addresses.
// A provider is shown as connected only when the server says its last test passed.

import { useState } from "react";
import { FIELD } from "@/lib/forms";
import {
  asErrors,
  BASE,
  BTN,
  BTN2,
  BTN_DANGER,
  call,
  CARD,
  Errors,
  fmtDate,
  fmtTk,
  humanize,
  LABEL,
  LoadError,
  Notice,
  Pager,
  Paginated,
  qs,
  Table,
  TD,
  TH,
  useGet,
  useLang,
  useT,
} from "./shared";

interface Sender {
  id: number;
  sender_id: string;
  type: "masking" | "non_masking";
  approved: boolean;
  rate_gsm: string | null;
  rate_unicode: string | null;
  is_default: boolean;
}
interface Provider {
  id: number;
  key: string;
  name: string;
  is_active: boolean;
  is_default: boolean;
  priority: number;
  balance: string | null;
  balance_checked_at: string | null;
  last_test_at: string | null;
  last_test_ok: boolean | null;
  last_test_message: string | null;
  demo: boolean;
  connected: boolean;
  settings: Record<string, { set: boolean; from: "server" | "dashboard" | null; value: string | null }>;
  missing: string[];
  sender_ids: Sender[];
}
interface GatewayData {
  providers: Provider[];
  webhooks: { token_set: boolean; delivery_path: string; inbound_path: string };
}
interface BalanceRow {
  id: number;
  type: string;
  amount: string;
  sms_credits: number | null;
  reference: string | null;
  note: string | null;
  created_at: string;
  provider?: { name: string } | null;
}

export function Gateway({ token }: { token: string }) {
  const t = useT();
  const [version, setVersion] = useState(0);
  const { data, error } = useGet<GatewayData>(token, `${BASE}/gateway`, version);
  const reload = () => setVersion((v) => v + 1);

  return (
    <section className="space-y-4">
      <p className="text-sm text-subtle">
        {t(
          "Keys are best kept in the server environment. Keys typed here are stored encrypted and are never shown again. A provider counts as connected only after its connection test passes.",
        )}
      </p>
      <LoadError error={error} />
      {(data?.providers ?? []).map((p) => (
        <ProviderCard key={p.id} p={p} token={token} onChange={reload} />
      ))}
      {data && (
        <div className={CARD}>
          <h3 className="font-semibold">{t("Delivery reports (webhooks)")}</h3>
          <p className="mt-1 text-sm text-subtle">
            {data.webhooks.token_set
              ? t("The webhook token is set on the server. Give the provider these addresses:")
              : t("SMS_WEBHOOK_TOKEN is not set on the server, so delivery reports are refused. Set it, then give the provider these addresses:")}
          </p>
          <ul className="mt-2 space-y-1 break-all font-mono text-xs">
            <li>{data.webhooks.delivery_path}</li>
            <li>{data.webhooks.inbound_path}</li>
          </ul>
        </div>
      )}
      {data && <Balance token={token} providers={data.providers} />}
    </section>
  );
}

function ProviderCard({
  p,
  token,
  onChange,
}: {
  p: Provider;
  token: string;
  onChange: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [priority, setPriority] = useState(String(p.priority));

  async function run(fn: () => Promise<unknown>, done: string) {
    setBusy(true);
    setErrors([]);
    setNotice("");
    try {
      await fn();
      setNotice(done);
      onChange();
    } catch (e) {
      setErrors(asErrors(e));
      onChange();
    } finally {
      setBusy(false);
    }
  }

  const state = p.demo
    ? { label: t("Demo mode"), tone: "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-300" }
    : p.connected
      ? { label: t("Connected (test passed)"), tone: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300" }
      : { label: t("Not connected"), tone: "bg-muted text-subtle" };

  return (
    <div className={CARD}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{p.name}</h3>
          <p className="text-xs text-subtle">
            {p.is_default ? t("Default provider") : t("Backup provider")} ·{" "}
            {p.is_active ? t("Active") : t("Inactive")}
          </p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${state.tone}`}>{state.label}</span>
      </div>
      {p.demo && (
        <p className="mt-2 text-sm text-subtle">
          {t("Demo mode records every SMS but sends nothing and costs nothing. Use it until a real provider passes its test.")}
        </p>
      )}
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-subtle">{t("Balance (from the provider)")}</dt>
          <dd className="tabular-nums">
            {p.balance === null ? "—" : fmtTk(p.balance, lang)}{" "}
            <span className="text-xs text-subtle">{fmtDate(p.balance_checked_at, lang)}</span>
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-subtle">{t("Last test")}</dt>
          <dd>
            {p.last_test_at ? fmtDate(p.last_test_at, lang) : t("Never tested")}
            {p.last_test_message && <span className="text-subtle"> · {t(p.last_test_message)}</span>}
          </dd>
        </div>
      </dl>

      {!p.demo && (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const settings = Object.fromEntries(
              Object.entries(values).filter(([, v]) => v !== undefined),
            );
            if (!Object.keys(settings).length) return;
            run(
              () => call(token, `/gateway/providers/${p.id}/settings`, { settings }, "PUT"),
              t("Saved. Run the connection test."),
            ).then(() => setValues({}));
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(p.settings).map(([k, s]) => (
              <label key={k} className="block">
                <span className={LABEL}>
                  {t(humanize(k))}{" "}
                  {s.set
                    ? `· ${s.from === "server" ? t("set on the server") : t("set here")}`
                    : `· ${t("not set")}`}
                </span>
                <input
                  className={FIELD}
                  type={k === "api_url" || k === "username" ? "text" : "password"}
                  autoComplete="off"
                  placeholder={k === "api_url" ? (s.value ?? "https://") : s.set ? "••••••" : ""}
                  value={values[k] ?? ""}
                  onChange={(e) => setValues({ ...values, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          {p.missing.length > 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              {t("Still missing")}: {p.missing.map((m) => t(humanize(m))).join(", ")}
            </p>
          )}
          <p className="text-xs text-subtle">
            {t("Leave a box empty to keep what is saved. A value saved here is used instead of the server's value.")}
          </p>
          <button className={BTN2} disabled={busy || !Object.keys(values).length}>
            {t("Save keys")}
          </button>
        </form>
      )}

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <button
          className={BTN}
          disabled={busy}
          onClick={() => run(() => call(token, `/gateway/providers/${p.id}/test`, {}), t("Test finished."))}
        >
          {t("Run connection test")}
        </button>
        <button
          className={BTN2}
          disabled={busy}
          onClick={() =>
            run(
              () => call(token, `/gateway/providers/${p.id}`, { is_active: !p.is_active }, "PATCH"),
              t("Saved."),
            )
          }
        >
          {p.is_active ? t("Switch off") : t("Switch on")}
        </button>
        {!p.is_default && (
          <button
            className={BTN2}
            disabled={busy}
            onClick={() =>
              run(() => call(token, `/gateway/providers/${p.id}`, { is_default: true }, "PATCH"), t("Saved."))
            }
          >
            {t("Make default")}
          </button>
        )}
        <label className="block w-28">
          <span className={LABEL}>{t("Backup order")}</span>
          <input
            className={FIELD}
            inputMode="numeric"
            value={priority}
            onChange={(e) => setPriority(e.target.value.replace(/\D/g, ""))}
            onBlur={() =>
              Number(priority) !== p.priority &&
              run(
                () => call(token, `/gateway/providers/${p.id}`, { priority: Number(priority) || 0 }, "PATCH"),
                t("Saved."),
              )
            }
          />
        </label>
      </div>
      <Errors list={errors} />
      <Notice text={notice} />

      {!p.demo && <Senders p={p} token={token} onChange={onChange} />}
    </div>
  );
}

function Senders({ p, token, onChange }: { p: Provider; token: string; onChange: () => void }) {
  const t = useT();
  const lang = useLang();
  const blank = { sender_id: "", type: "non_masking", approved: false, rate_gsm: "", rate_unicode: "", is_default: false };
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<number | null>(null);

  async function run(fn: () => Promise<unknown>) {
    setErrors([]);
    try {
      await fn();
      onChange();
      return true;
    } catch (e) {
      setErrors(asErrors(e));
      return false;
    }
  }

  return (
    <div className="mt-5 border-t border-line pt-4">
      <h4 className="text-sm font-semibold">{t("Sender IDs and rates")}</h4>
      <p className="text-xs text-subtle">
        {t("Enter the per-SMS rate from your provider's invoice or account page. Without a rate, the cost is shown as unknown, never guessed.")}
      </p>
      {p.sender_ids.length > 0 && (
        <div className="mt-2">
          <Table>
            <thead className="bg-muted">
              <tr>
                <th className={TH}>{t("Sender ID")}</th>
                <th className={TH}>{t("Type")}</th>
                <th className={TH}>{t("Approved by operator")}</th>
                <th className={TH}>{t("Rate, English SMS")}</th>
                <th className={TH}>{t("Rate, Bangla SMS")}</th>
                <th className={TH}></th>
              </tr>
            </thead>
            <tbody>
              {p.sender_ids.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className={TD}>
                    {s.sender_id} {s.is_default && <span className="text-xs text-subtle">({t("default")})</span>}
                  </td>
                  <td className={TD}>{t(humanize(s.type))}</td>
                  <td className={TD}>
                    <input
                      type="checkbox"
                      aria-label={t("Approved by operator")}
                      checked={s.approved}
                      onChange={(e) =>
                        run(() => call(token, `/gateway/senders/${s.id}`, { approved: e.target.checked }, "PATCH"))
                      }
                    />
                  </td>
                  <td className={`${TD} tabular-nums`}>{fmtTk(s.rate_gsm, lang)}</td>
                  <td className={`${TD} tabular-nums`}>{fmtTk(s.rate_unicode, lang)}</td>
                  <td className={TD}>
                    <span className="flex flex-wrap gap-1">
                      {!s.is_default && (
                        <button
                          className={BTN2}
                          onClick={() =>
                            run(() => call(token, `/gateway/senders/${s.id}`, { is_default: true }, "PATCH"))
                          }
                        >
                          {t("Make default")}
                        </button>
                      )}
                      {confirm === s.id ? (
                        <>
                          <button
                            className={BTN_DANGER}
                            onClick={() =>
                              run(() => call(token, `/gateway/senders/${s.id}`, undefined, "DELETE")).then(() =>
                                setConfirm(null),
                              )
                            }
                          >
                            {t("Yes, remove")}
                          </button>
                          <button className={BTN2} onClick={() => setConfirm(null)}>
                            {t("Keep")}
                          </button>
                        </>
                      ) : (
                        <button className={BTN_DANGER} onClick={() => setConfirm(s.id)}>
                          {t("Remove")}
                        </button>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
      <form
        className="mt-3 grid gap-3 sm:grid-cols-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run(() =>
            call(token, `/gateway/providers/${p.id}/senders`, {
              ...form,
              rate_gsm: form.rate_gsm === "" ? null : Number(form.rate_gsm),
              rate_unicode: form.rate_unicode === "" ? null : Number(form.rate_unicode),
            }),
          );
          if (ok) setForm(blank);
        }}
      >
        <label className="block">
          <span className={LABEL}>{t("Sender ID")}</span>
          <input
            className={FIELD}
            required
            maxLength={20}
            value={form.sender_id}
            onChange={(e) => setForm({ ...form, sender_id: e.target.value })}
          />
        </label>
        <label className="block">
          <span className={LABEL}>{t("Type")}</span>
          <select className={FIELD} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="non_masking">{t("Non masking")}</option>
            <option value="masking">{t("Masking")}</option>
          </select>
        </label>
        <label className="block">
          <span className={LABEL}>{t("Rate, English SMS (৳)")}</span>
          <input
            className={FIELD}
            inputMode="decimal"
            value={form.rate_gsm}
            onChange={(e) => setForm({ ...form, rate_gsm: e.target.value.replace(/[^\d.]/g, "") })}
          />
        </label>
        <label className="block">
          <span className={LABEL}>{t("Rate, Bangla SMS (৳)")}</span>
          <input
            className={FIELD}
            inputMode="decimal"
            value={form.rate_unicode}
            onChange={(e) => setForm({ ...form, rate_unicode: e.target.value.replace(/[^\d.]/g, "") })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.approved} onChange={(e) => setForm({ ...form, approved: e.target.checked })} />
          {t("Approved by operator")}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_default} onChange={(e) => setForm({ ...form, is_default: e.target.checked })} />
          {t("Default sender")}
        </label>
        <div className="sm:col-span-3">
          <button className={BTN2}>{t("Add sender ID")}</button>
        </div>
      </form>
      <Errors list={errors} />
    </div>
  );
}

function Balance({ token, providers }: { token: string; providers: Provider[] }) {
  const t = useT();
  const lang = useLang();
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const { data, error } = useGet<Paginated<BalanceRow>>(token, `${BASE}/gateway/balance${qs({ page })}`, version);
  const real = providers.filter((p) => !p.demo);
  const blank = { provider_id: real[0]?.id ?? 0, type: "purchase", amount: "", sms_credits: "", reference: "", note: "" };
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");

  return (
    <div className={CARD}>
      <h3 className="font-semibold">{t("Balance and purchases")}</h3>
      <p className="text-xs text-subtle">
        {t("Record each SMS credit purchase with the invoice or receipt number. Provider balance checks are added by themselves.")}
      </p>
      {real.length > 0 && (
        <form
          className="mt-3 grid gap-3 sm:grid-cols-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setErrors([]);
            setNotice("");
            try {
              await call(token, "/gateway/balance", {
                ...form,
                amount: Number(form.amount),
                sms_credits: form.sms_credits === "" ? null : Number(form.sms_credits),
                reference: form.reference || null,
                note: form.note || null,
              });
              setForm(blank);
              setNotice(t("Saved."));
              setVersion((v) => v + 1);
            } catch (err) {
              setErrors(asErrors(err));
            }
          }}
        >
          <label className="block">
            <span className={LABEL}>{t("Provider")}</span>
            <select
              className={FIELD}
              value={form.provider_id}
              onChange={(e) => setForm({ ...form, provider_id: Number(e.target.value) })}
            >
              {real.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>{t("Type")}</span>
            <select className={FIELD} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="purchase">{t("Purchase")}</option>
              <option value="adjustment">{t("Adjustment")}</option>
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>{t("Amount (৳)")}</span>
            <input
              className={FIELD}
              required
              inputMode="decimal"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/[^\d.-]/g, "") })}
            />
          </label>
          <label className="block">
            <span className={LABEL}>{t("SMS credits (optional)")}</span>
            <input
              className={FIELD}
              inputMode="numeric"
              value={form.sms_credits}
              onChange={(e) => setForm({ ...form, sms_credits: e.target.value.replace(/\D/g, "") })}
            />
          </label>
          <label className="block">
            <span className={LABEL}>{t("Invoice or receipt number")}</span>
            <input
              className={FIELD}
              required={form.type === "purchase"}
              maxLength={120}
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
            />
          </label>
          <label className="block">
            <span className={LABEL}>{t("Note (optional)")}</span>
            <input
              className={FIELD}
              maxLength={255}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </label>
          <div className="sm:col-span-3">
            <button className={BTN2}>{t("Record")}</button>
          </div>
        </form>
      )}
      <Errors list={errors} />
      <Notice text={notice} />
      <LoadError error={error} />
      {data && data.data.length > 0 && (
        <div className="mt-3">
          <Table>
            <thead className="bg-muted">
              <tr>
                <th className={TH}>{t("Date")}</th>
                <th className={TH}>{t("Provider")}</th>
                <th className={TH}>{t("Type")}</th>
                <th className={TH}>{t("Amount")}</th>
                <th className={TH}>{t("SMS credits")}</th>
                <th className={TH}>{t("Reference")}</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className={TD}>{fmtDate(r.created_at, lang)}</td>
                  <td className={TD}>{r.provider?.name ?? "—"}</td>
                  <td className={TD}>{t(humanize(r.type))}</td>
                  <td className={`${TD} tabular-nums`}>{fmtTk(r.amount, lang)}</td>
                  <td className={`${TD} tabular-nums`}>{r.sms_credits ?? "—"}</td>
                  <td className={TD}>
                    {r.reference ?? "—"}
                    {r.note && <div className="text-xs text-subtle">{r.note}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pager page={data.current_page} last={data.last_page} total={data.total} onPage={setPage} />
        </div>
      )}
    </div>
  );
}
