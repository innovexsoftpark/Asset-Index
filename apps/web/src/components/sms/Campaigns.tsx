"use client";

// Campaigns: list, composer with live audience and cost estimate, and the
// detail view that walks a campaign through test, approval, sending and progress.

import { useEffect, useState } from "react";
import { FIELD } from "@/lib/forms";
import {
  asErrors,
  BASE,
  Badge,
  BTN,
  BTN2,
  BTN_DANGER,
  call,
  CARD,
  CATEGORIES,
  Errors,
  fmtDate,
  fmtNum,
  fmtTk,
  humanize,
  INTERESTS,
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
import { TextBox } from "./TextBox";
import type { Template } from "./Templates";

type Mode = "all" | "groups" | "contacts";
interface Audience {
  mode: Mode;
  group_ids: number[];
  contact_ids: number[];
  categories: string[];
  interests: string[];
  locations: string[];
  budget_min: number | null;
  budget_max: number | null;
}
interface Progress {
  total: number;
  queued: number;
  sent: number;
  delivered: number;
  failed: number;
  demo: number;
  cancelled: number;
  percent: number;
  segments: number;
  cost: number;
  status?: string;
}
interface Campaign {
  id: number;
  name: string;
  description: string | null;
  type: "transactional" | "promotional";
  body: string;
  template_id: number | null;
  listing_id: number | null;
  audience: Audience;
  status: string;
  scheduled_at: string | null;
  estimated_recipients: number | null;
  estimated_segments: number | null;
  estimated_cost: string | null;
  created_by: number;
  created_at: string;
  creator?: { id: number; name: string } | null;
  approver?: { id: number; name: string } | null;
  listing?: { id: number; title: string } | null;
  provider?: { id: number; name: string } | null;
  sender?: { id: number; sender_id: string } | null;
  approvals?: {
    id: number;
    action: string;
    note: string | null;
    created_at: string;
    user?: { name: string } | null;
  }[];
  progress: Progress;
}
interface Estimate {
  recipients: number;
  segments: number;
  gsm_segments: number;
  unicode_segments: number;
  cost: number | null;
  rate_missing: boolean;
  sampled: boolean;
  breakdown: {
    matched: number;
    eligible: number;
    suppressed: number;
    no_consent: number;
  };
  demo: boolean;
  provider: string | null;
  sender: string | null;
  text: string;
  unknown_placeholders: string[];
  needs_approval: boolean;
}
interface Group {
  id: number;
  name: string;
  contacts_count: number;
}

const STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "rejected",
  "scheduled",
  "sending",
  "paused",
  "completed",
  "cancelled",
];

const EMPTY_AUDIENCE: Audience = {
  mode: "all",
  group_ids: [],
  contact_ids: [],
  categories: [],
  interests: [],
  locations: [],
  budget_min: null,
  budget_max: null,
};

export function Campaigns({
  token,
  meId,
  canCreate,
  canApprove,
}: {
  token: string;
  meId?: number | null;
  canCreate: boolean;
  canApprove: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [view, setView] = useState<
    { kind: "list" } | { kind: "new" } | { kind: "edit"; c: Campaign } | { kind: "show"; id: number }
  >({ kind: "list" });

  const list = useGet<Paginated<Campaign>>(
    token,
    view.kind === "list" ? `${BASE}/campaigns${qs({ status, page })}` : null,
    version,
  );

  if (view.kind === "new" || view.kind === "edit") {
    return (
      <Composer
        token={token}
        initial={view.kind === "edit" ? view.c : null}
        onDone={(id) => {
          setVersion((v) => v + 1);
          setView(id ? { kind: "show", id } : { kind: "list" });
        }}
      />
    );
  }
  if (view.kind === "show") {
    return (
      <Detail
        token={token}
        id={view.id}
        meId={meId}
        canCreate={canCreate}
        canApprove={canApprove}
        onBack={() => {
          setVersion((v) => v + 1);
          setView({ kind: "list" });
        }}
        onEdit={(c) => setView({ kind: "edit", c })}
      />
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="block">
          <span className={LABEL}>{t("Status")}</span>
          <select
            className={FIELD}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("All")}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(humanize(s))}
              </option>
            ))}
          </select>
        </label>
        {canCreate && (
          <button className={BTN} onClick={() => setView({ kind: "new" })}>
            {t("New campaign")}
          </button>
        )}
      </div>
      <LoadError error={list.error} />
      {list.data && list.data.data.length === 0 && (
        <p className="text-sm text-subtle">{t("No campaigns yet.")}</p>
      )}
      {list.data && list.data.data.length > 0 && (
        <Table>
          <thead className="bg-muted">
            <tr>
              <th className={TH}>{t("Name")}</th>
              <th className={TH}>{t("Type")}</th>
              <th className={TH}>{t("Status")}</th>
              <th className={TH}>{t("Recipients")}</th>
              <th className={TH}>{t("Progress")}</th>
              <th className={TH}>{t("Cost")}</th>
              <th className={TH}>{t("Created")}</th>
            </tr>
          </thead>
          <tbody>
            {list.data.data.map((c) => (
              <tr key={c.id} className="border-t border-line">
                <td className={TD}>
                  <button
                    className="text-left font-medium text-brand underline-offset-2 hover:underline"
                    onClick={() => setView({ kind: "show", id: c.id })}
                  >
                    {c.name}
                  </button>
                  <div className="text-xs text-subtle">
                    {c.creator?.name ?? ""}
                  </div>
                </td>
                <td className={TD}>{t(humanize(c.type))}</td>
                <td className={TD}>
                  <Badge status={c.status} />
                </td>
                <td className={`${TD} tabular-nums`}>
                  {c.estimated_recipients === null
                    ? "—"
                    : fmtNum(c.estimated_recipients, lang)}
                </td>
                <td className={`${TD} tabular-nums`}>
                  {c.progress.total ? `${fmtNum(c.progress.percent, lang)}%` : "—"}
                </td>
                <td className={`${TD} tabular-nums`}>
                  {c.progress.total
                    ? fmtTk(c.progress.cost, lang)
                    : fmtTk(c.estimated_cost, lang)}
                </td>
                <td className={TD}>{fmtDate(c.created_at, lang)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {list.data && (
        <Pager
          page={list.data.current_page}
          last={list.data.last_page}
          total={list.data.total}
          onPage={setPage}
        />
      )}
    </section>
  );
}

/* ---------- composer ---------- */

function toggle<T>(list: T[], v: T) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

function Composer({
  token,
  initial,
  onDone,
}: {
  token: string;
  initial: Campaign | null;
  onDone: (id: number | null) => void;
}) {
  const t = useT();
  const lang = useLang();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [type, setType] = useState<"transactional" | "promotional">(
    initial?.type ?? "promotional",
  );
  const [body, setBody] = useState(initial?.body ?? "");
  const [templateId, setTemplateId] = useState<number | null>(
    initial?.template_id ?? null,
  );
  const [listingId, setListingId] = useState(
    initial?.listing_id ? String(initial.listing_id) : "",
  );
  const [aud, setAud] = useState<Audience>({
    ...EMPTY_AUDIENCE,
    ...(initial?.audience ?? {}),
  });
  const [locations, setLocations] = useState(
    (initial?.audience?.locations ?? []).join(", "),
  );
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [estErrors, setEstErrors] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const templates = useGet<{ templates: Template[] }>(
    token,
    `${BASE}/templates`,
  );
  const groups = useGet<Group[]>(token, `${BASE}/groups`);
  const approved = (templates.data?.templates ?? []).filter(
    (x) => x.status === "approved",
  );

  const audience: Audience = {
    ...aud,
    locations: locations
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
  const payloadKey = JSON.stringify({ body, type, audience, listingId });

  // Live estimate: recalculated half a second after the last change.
  useEffect(() => {
    if (!body.trim()) return;
    const timer = setTimeout(() => {
      call<Estimate>(token, "/campaigns/estimate", {
        body,
        type,
        audience,
        listing_id: listingId ? Number(listingId) : null,
      })
        .then((e) => {
          setEstimate(e);
          setEstErrors([]);
        })
        .catch((e) => setEstErrors(asErrors(e)));
    }, 500);
    return () => clearTimeout(timer);
    // payloadKey holds every input of the estimate
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payloadKey, token]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors([]);
    const payload = {
      name,
      description: description || null,
      type,
      body,
      template_id: templateId,
      listing_id: listingId ? Number(listingId) : null,
      audience,
    };
    try {
      const saved = initial
        ? await call<Campaign>(token, `/campaigns/${initial.id}`, payload, "PATCH")
        : await call<Campaign>(token, "/campaigns", payload);
      onDone(saved.id);
    } catch (err) {
      setErrors(asErrors(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-4">
        <div className={CARD}>
          <h2 className="text-base font-semibold">
            {initial ? t("Edit campaign") : t("New campaign")}
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className={LABEL}>{t("Name")}</span>
              <input
                className={FIELD}
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={LABEL}>{t("Description (optional)")}</span>
              <input
                className={FIELD}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label className="block">
              <span className={LABEL}>{t("Type")}</span>
              <select
                className={FIELD}
                value={type}
                onChange={(e) =>
                  setType(e.target.value as "transactional" | "promotional")
                }
              >
                <option value="promotional">{t("Promotional")}</option>
                <option value="transactional">{t("Transactional")}</option>
              </select>
            </label>
            <label className="block">
              <span className={LABEL}>{t("Approved template (optional)")}</span>
              <select
                className={FIELD}
                value={templateId ?? ""}
                onChange={(e) => {
                  const id = e.target.value ? Number(e.target.value) : null;
                  setTemplateId(id);
                  const tpl = approved.find((x) => x.id === id);
                  if (tpl) {
                    setBody(tpl.body);
                    setType(tpl.type);
                  }
                }}
              >
                <option value="">{t("Write my own text")}</option>
                {approved.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-2 text-xs text-subtle">
            {type === "promotional"
              ? t(
                  "Promotional SMS go only to contacts who gave consent and are not on the do-not-SMS list.",
                )
              : t(
                  "Transactional SMS are service messages (a reply, a visit time). Do not use them for offers.",
                )}
          </p>
          <div className="mt-3">
            <TextBox label={t("Message")} value={body} onChange={setBody} required />
          </div>
          <label className="mt-3 block">
            <span className={LABEL}>
              {t("Listing ID (needed when the text uses property details)")}
            </span>
            <input
              className={FIELD}
              inputMode="numeric"
              value={listingId}
              onChange={(e) => setListingId(e.target.value.replace(/\D/g, ""))}
            />
          </label>
        </div>

        <fieldset className={CARD}>
          <legend className="px-1 text-base font-semibold">{t("Audience")}</legend>
          <div className="flex flex-wrap gap-3 text-sm">
            {(["all", "groups"] as Mode[]).map((m) => (
              <label key={m} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="mode"
                  checked={aud.mode === m}
                  onChange={() => setAud({ ...aud, mode: m })}
                />
                {m === "all" ? t("All contacts") : t("Chosen groups")}
              </label>
            ))}
            {aud.mode === "contacts" && (
              <span className="text-subtle">
                {t("{n} chosen contacts", { n: aud.contact_ids.length })}
              </span>
            )}
          </div>
          {aud.mode === "groups" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {(groups.data ?? []).map((g) => (
                <label
                  key={g.id}
                  className="flex items-center gap-2 rounded-lg border border-line px-2 py-1 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={aud.group_ids.includes(g.id)}
                    onChange={() =>
                      setAud({ ...aud, group_ids: toggle(aud.group_ids, g.id) })
                    }
                  />
                  {g.name}{" "}
                  <span className="text-xs text-subtle">
                    ({fmtNum(g.contacts_count, lang)})
                  </span>
                </label>
              ))}
              {groups.data?.length === 0 && (
                <p className="text-sm text-subtle">{t("No groups yet.")}</p>
              )}
            </div>
          )}
          <p className="mt-4 text-xs font-medium text-subtle">
            {t("Narrow down (optional)")}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <label key={c} className="flex items-center gap-1 text-sm">
                <input
                  type="checkbox"
                  checked={aud.categories.includes(c)}
                  onChange={() =>
                    setAud({ ...aud, categories: toggle(aud.categories, c) })
                  }
                />
                {t(humanize(c))}
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {INTERESTS.map((c) => (
              <label key={c} className="flex items-center gap-1 text-sm">
                <input
                  type="checkbox"
                  checked={aud.interests.includes(c)}
                  onChange={() =>
                    setAud({ ...aud, interests: toggle(aud.interests, c) })
                  }
                />
                {t(humanize(c))}
              </label>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="block sm:col-span-3">
              <span className={LABEL}>{t("Locations, separated by commas")}</span>
              <input
                className={FIELD}
                value={locations}
                onChange={(e) => setLocations(e.target.value)}
              />
            </label>
            <label className="block">
              <span className={LABEL}>{t("Budget from (৳)")}</span>
              <input
                className={FIELD}
                inputMode="numeric"
                value={aud.budget_min ?? ""}
                onChange={(e) =>
                  setAud({
                    ...aud,
                    budget_min: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null,
                  })
                }
              />
            </label>
            <label className="block">
              <span className={LABEL}>{t("Budget to (৳)")}</span>
              <input
                className={FIELD}
                inputMode="numeric"
                value={aud.budget_max ?? ""}
                onChange={(e) =>
                  setAud({
                    ...aud,
                    budget_max: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null,
                  })
                }
              />
            </label>
          </div>
        </fieldset>
        <Errors list={errors} />
        <div className="flex flex-wrap gap-2">
          <button className={BTN} disabled={saving}>
            {saving ? t("Saving…") : t("Save as draft")}
          </button>
          <button type="button" className={BTN2} onClick={() => onDone(initial?.id ?? null)}>
            {t("Cancel")}
          </button>
        </div>
      </div>
      <aside className="min-w-0">
        <EstimateCard estimate={body.trim() ? estimate : null} errors={estErrors} />
      </aside>
    </form>
  );
}

function EstimateCard({
  estimate,
  errors,
}: {
  estimate: Estimate | null;
  errors: string[];
}) {
  const t = useT();
  const lang = useLang();
  return (
    <div className={`${CARD} lg:sticky lg:top-4`} aria-live="polite">
      <h3 className="text-sm font-semibold">{t("Before you send")}</h3>
      {!estimate && !errors.length && (
        <p className="mt-2 text-sm text-subtle">
          {t("Write the message to see who gets it and what it costs.")}
        </p>
      )}
      <Errors list={errors} />
      {estimate && (
        <dl className="mt-3 space-y-2 text-sm">
          <Row k={t("Will receive it")} v={fmtNum(estimate.recipients, lang)} strong />
          <Row k={t("Matched the filters")} v={fmtNum(estimate.breakdown.matched, lang)} />
          <Row k={t("Left out: no consent")} v={fmtNum(estimate.breakdown.no_consent, lang)} />
          <Row k={t("Left out: do-not-SMS list")} v={fmtNum(estimate.breakdown.suppressed, lang)} />
          <Row k={t("SMS segments")} v={fmtNum(estimate.segments, lang)} />
          <Row
            k={t("Estimated cost")}
            v={estimate.cost === null ? t("No rate set") : fmtTk(estimate.cost, lang)}
            strong
          />
          <Row k={t("Provider")} v={estimate.provider ?? "—"} />
          <Row k={t("Sender ID")} v={estimate.sender ?? "—"} />
          {estimate.sampled && (
            <p className="text-xs text-subtle">
              {t("Segments and cost are worked out from a sample of the audience.")}
            </p>
          )}
          {estimate.rate_missing && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              {t(
                "No verified rate is saved for this sender, so the cost is unknown. Add the rate under Gateway and costs.",
              )}
            </p>
          )}
          {estimate.demo && (
            <p className="text-xs text-violet-700 dark:text-violet-300">
              {t("Demo mode: no real SMS will be sent.")}
            </p>
          )}
          {estimate.needs_approval && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              {t("This campaign needs a second person to approve it before sending.")}
            </p>
          )}
          {estimate.unknown_placeholders.length > 0 && (
            <p className="text-xs text-red-600">
              {t("Unknown placeholder")}: {estimate.unknown_placeholders.join(", ")}
            </p>
          )}
          {estimate.text && (
            <div>
              <dt className="text-xs text-subtle">{t("Example message")}</dt>
              <dd className="mt-1 whitespace-pre-wrap rounded-lg bg-muted p-2 text-xs">
                {estimate.text}
              </dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: React.ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-subtle">{k}</dt>
      <dd className={`tabular-nums ${strong ? "font-semibold" : ""}`}>{v}</dd>
    </div>
  );
}

/* ---------- detail ---------- */

function Detail({
  token,
  id,
  meId,
  canCreate,
  canApprove,
  onBack,
  onEdit,
}: {
  token: string;
  id: number;
  meId?: number | null;
  canCreate: boolean;
  canApprove: boolean;
  onBack: () => void;
  onEdit: (c: Campaign) => void;
}) {
  const t = useT();
  const lang = useLang();
  const [version, setVersion] = useState(0);
  const { data: c, error } = useGet<Campaign>(token, `${BASE}/campaigns/${id}`, version);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [testPhones, setTestPhones] = useState("");
  const [note, setNote] = useState("");
  const [when, setWhen] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [live, setLive] = useState<Progress | null>(null);

  const running = c && (c.status === "sending" || c.status === "approved" || c.status === "scheduled");

  // Poll progress every 5 seconds while the campaign is going out.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      call<Progress>(token, `/campaigns/${id}/progress`, undefined, "GET")
        .then((p) => {
          setLive(p);
          if (p.status && p.status !== c?.status) setVersion((v) => v + 1);
        })
        .catch(() => undefined);
    }, 5000);
    return () => clearInterval(timer);
  }, [running, token, id, c?.status]);

  async function act(path: string, body?: unknown, method = "POST", done = "") {
    setBusy(true);
    setErrors([]);
    setNotice("");
    try {
      await call(token, `/campaigns/${id}${path}`, body, method);
      setNotice(done);
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      setErrors(asErrors(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (error) return <LoadError error={error} />;
  if (!c) return <p className="text-sm text-subtle">{t("Loading…")}</p>;

  const p = live ?? c.progress;
  const mine = meId != null && c.created_by === meId;
  const editable = c.status === "draft" || c.status === "rejected";

  return (
    <section className="space-y-4">
      <button className={BTN2} onClick={onBack}>
        ← {t("All campaigns")}
      </button>
      <div className={CARD}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{c.name}</h2>
            {c.description && <p className="text-sm text-subtle">{c.description}</p>}
            <p className="mt-1 text-xs text-subtle">
              {t(humanize(c.type))} · {t("by {name}", { name: c.creator?.name ?? "—" })} ·{" "}
              {fmtDate(c.created_at, lang)}
              {c.listing && ` · ${t("Listing")}: ${c.listing.title}`}
            </p>
          </div>
          <Badge status={c.status} />
        </div>
        <p className="mt-3 whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm">{c.body}</p>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
          <Row k={t("Recipients")} v={c.estimated_recipients === null ? "—" : fmtNum(c.estimated_recipients, lang)} />
          <Row k={t("Segments")} v={c.estimated_segments === null ? "—" : fmtNum(c.estimated_segments, lang)} />
          <Row k={t("Estimated cost")} v={fmtTk(c.estimated_cost, lang)} />
          <Row k={t("Scheduled for")} v={fmtDate(c.scheduled_at, lang)} />
        </div>
      </div>

      {p.total > 0 && (
        <div className={CARD}>
          <h3 className="text-sm font-semibold">{t("Progress")}</h3>
          <div
            className="mt-2 h-3 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={p.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full bg-brand" style={{ width: `${p.percent}%` }} />
          </div>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
            <Row k={t("Queued")} v={fmtNum(p.queued, lang)} />
            <Row k={t("Sent")} v={fmtNum(p.sent, lang)} />
            <Row k={t("Delivered")} v={fmtNum(p.delivered, lang)} />
            <Row k={t("Failed")} v={fmtNum(p.failed, lang)} />
            <Row k={t("Demo (not sent)")} v={fmtNum(p.demo, lang)} />
            <Row k={t("Cancelled")} v={fmtNum(p.cancelled, lang)} />
            <Row k={t("Segments")} v={fmtNum(p.segments, lang)} />
            <Row k={t("Cost so far")} v={fmtTk(p.cost, lang)} />
          </div>
        </div>
      )}

      <div className={CARD}>
        <h3 className="text-sm font-semibold">{t("Actions")}</h3>
        <div className="mt-3 space-y-4">
          {editable && canCreate && (
            <div className="flex flex-wrap gap-2">
              <button className={BTN2} onClick={() => onEdit(c)}>
                {t("Edit")}
              </button>
              <button
                className={BTN}
                disabled={busy}
                onClick={() => act("/submit", {}, "POST", t("Submitted."))}
              >
                {t("Submit for sending")}
              </button>
              {!confirmDelete ? (
                <button className={BTN_DANGER} onClick={() => setConfirmDelete(true)}>
                  {t("Delete")}
                </button>
              ) : (
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  {t("Delete this campaign?")}
                  <button
                    className={BTN_DANGER}
                    disabled={busy}
                    onClick={async () => {
                      if (await act("", undefined, "DELETE")) onBack();
                    }}
                  >
                    {t("Yes, delete")}
                  </button>
                  <button className={BTN2} onClick={() => setConfirmDelete(false)}>
                    {t("Keep")}
                  </button>
                </span>
              )}
            </div>
          )}

          {!["completed", "cancelled"].includes(c.status) && (
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                act(
                  "/test",
                  { phones: testPhones.split(",").map((s) => s.trim()).filter(Boolean) },
                  "POST",
                  t("Test SMS queued."),
                );
              }}
            >
              <label className="block min-w-0 flex-1">
                <span className={LABEL}>
                  {t("Test SMS to staff phones (up to 5, separated by commas)")}
                </span>
                <input
                  className={FIELD}
                  value={testPhones}
                  onChange={(e) => setTestPhones(e.target.value)}
                  placeholder="01XXXXXXXXX"
                />
              </label>
              <button className={BTN2} disabled={busy || !testPhones.trim()}>
                {t("Send test")}
              </button>
            </form>
          )}

          {c.status === "pending_approval" && canApprove && !mine && (
            <div className="space-y-2">
              <label className="block">
                <span className={LABEL}>{t("Note (needed to reject)")}</span>
                <input className={FIELD} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  className={BTN}
                  disabled={busy}
                  onClick={() => act("/approve", { note: note || null }, "POST", t("Approved."))}
                >
                  {t("Approve")}
                </button>
                <button
                  className={BTN_DANGER}
                  disabled={busy || !note.trim()}
                  onClick={() => act("/reject", { note }, "POST", t("Rejected."))}
                >
                  {t("Reject")}
                </button>
              </div>
            </div>
          )}
          {c.status === "pending_approval" && (mine || !canApprove) && (
            <p className="text-sm text-subtle">
              {t("Waiting for someone with approval rights. You cannot approve your own campaign.")}
            </p>
          )}

          {(c.status === "approved" || c.status === "scheduled") && (mine || canApprove) && (
            <div className="flex flex-wrap items-end gap-2">
              <button
                className={BTN}
                disabled={busy}
                onClick={() => act("/send", {}, "POST", t("Sending started."))}
              >
                {t("Send now")}
              </button>
              <label className="block">
                <span className={LABEL}>{t("Or schedule (Bangladesh time)")}</span>
                <input
                  type="datetime-local"
                  className={FIELD}
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                />
              </label>
              <button
                className={BTN2}
                disabled={busy || !when}
                onClick={() =>
                  act("/send", { scheduled_at: `${when}:00+06:00` }, "POST", t("Scheduled."))
                }
              >
                {t("Schedule")}
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {c.status === "sending" && (
              <button className={BTN2} disabled={busy} onClick={() => act("/pause", {}, "POST", t("Paused."))}>
                {t("Pause")}
              </button>
            )}
            {c.status === "paused" && (
              <button className={BTN2} disabled={busy} onClick={() => act("/resume", {}, "POST", t("Resumed."))}>
                {t("Resume")}
              </button>
            )}
            {["pending_approval", "approved", "scheduled", "sending", "paused"].includes(c.status) && (
              <button className={BTN_DANGER} disabled={busy} onClick={() => act("/cancel", {}, "POST", t("Cancelled."))}>
                {t("Cancel campaign")}
              </button>
            )}
          </div>
          <Errors list={errors} />
          <Notice text={notice} />
        </div>
      </div>

      {c.approvals && c.approvals.length > 0 && (
        <div className={CARD}>
          <h3 className="text-sm font-semibold">{t("History")}</h3>
          <ol className="mt-2 space-y-2 text-sm">
            {c.approvals.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-x-2">
                <span className="text-subtle">{fmtDate(a.created_at, lang)}</span>
                <span className="font-medium">{a.user?.name ?? "—"}</span>
                <Badge status={a.action} />
                {a.note && <span className="text-subtle">“{a.note}”</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
