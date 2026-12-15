"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { CrmPipeline } from "@/components/CrmPipeline";
import { asErrors, sendJSON } from "@/lib/forms";
import { usePermissions } from "@/lib/permissions";
import { sessionSnapshot, subscribeSession } from "@/lib/session";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

const KINDS = [
  ["leads", "Contact & advertise"],
  ["inquiries", "Listing messages & visits"],
  ["home-loans", "Home loan requests"],
] as const;
type Kind = (typeof KINDS)[number][0];

const STATUSES = [
  "new",
  "contacted",
  "qualified",
  "visit",
  "negotiation",
  "won",
  "lost",
] as const;

interface Summary {
  kinds: Record<
    Kind,
    { total: number; new_this_week: number; by_status: Record<string, number> }
  >;
  follow_ups_due: number;
  visit_requests_upcoming: number;
  listings: Record<string, number>;
  newsletter_subscribers: number;
}

interface Row {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  source?: string;
  role?: string | null;
  employment?: string;
  loan_amount?: number | null;
  listing?: { slug: string; title: string } | null;
  preferred_visit_at?: string | null;
  status: string;
  notes: string | null;
  follow_up_at: string | null;
  created_at: string;
}

const dt = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

async function fetchCrm(
  token: string,
  kind: Kind,
  filter: string,
): Promise<[Summary, Row[]]> {
  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
  const qs = filter === "due" ? "?due=1" : filter ? `?status=${filter}` : "";
  const get = async (path: string) => {
    const res = await fetch(`${API}${path}`, { headers });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  };
  const [s, r] = await Promise.all([
    get("/admin/crm/summary"),
    get(`/admin/crm/${kind}${qs}`),
  ]);
  return [s as Summary, (r.data ?? []) as Row[]];
}

/** Admin-only sales dashboard: lead counts, follow-ups due, and the lead pipeline. */
export function CrmDashboard() {
  const raw = useSyncExternalStore(
    subscribeSession,
    sessionSnapshot,
    () => null,
  );
  const session = raw
    ? (JSON.parse(raw) as { token: string; user: { role?: string } })
    : null;
  const token = session?.token;
  const access = usePermissions(token);
  // Admins, and staff whose role includes "crm.view".
  const isAdmin = session?.user.role === "admin" || access.can("crm.view");

  const [summary, setSummary] = useState<Summary | null>(null);
  const [kind, setKind] = useState<Kind>("leads");
  const [filter, setFilter] = useState<string>("");
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [view, setView] = useState<"pipeline" | "list">("pipeline");

  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!token || !isAdmin) return;
    let alive = true;
    fetchCrm(token, kind, filter).then(
      ([s, r]) => {
        if (!alive) return;
        setSummary(s);
        setRows(r);
        setError("");
      },
      () =>
        alive && setError("Could not load the dashboard. Is the API running?"),
    );
    return () => {
      alive = false;
    };
  }, [token, isAdmin, kind, filter, version]);

  if (session && !access.loaded) {
    return (
      <p className="mx-auto max-w-xl px-4 py-16 text-center text-subtle">
        Loading…
      </p>
    );
  }

  if (!session || !isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Sales dashboard</h1>
        <p className="mt-3 text-subtle">
          This page is for the Asset Index team. Please{" "}
          <Link href="/login" className="text-brand underline">
            log in
          </Link>{" "}
          with a staff account that can see leads.
        </p>
      </div>
    );
  }

  const cards: [string, number | string][] = summary
    ? [
        ["Follow-ups due today", summary.follow_ups_due],
        ["Upcoming visit requests", summary.visit_requests_upcoming],
        ...KINDS.map(([k, label]): [string, string] => [
          label,
          `${summary.kinds[k].total} (${summary.kinds[k].new_this_week} this week)`,
        ]),
        ["Newsletter subscribers", summary.newsletter_subscribers],
        ["Published listings", summary.listings.published ?? 0],
        ["Listings awaiting review", summary.listings.pending ?? 0],
      ]
    : [];

  const funnel = summary?.kinds[kind];

  return (
    <div className="mx-auto max-w-[96rem] px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Sales dashboard
          </h1>
          <p className="mt-1 text-sm text-subtle">
            Every enquiry from the site, from first message to closed deal.{" "}
            <Link
              href="/dashboard/listings"
              className="font-semibold text-brand underline"
            >
              Ads to check, reports and users
            </Link>
          </p>
          {(access.can("branches.view") ||
            access.can("staff.view") ||
            access.can("audit.view")) && (
            <Link
              href="/dashboard/organisation"
              className="mt-2 inline-block text-sm font-medium text-brand underline"
            >
              Branches, staff and roles
            </Link>
          )}
          {access.can("sms.view") && (
            <Link
              href="/dashboard/sms"
              className="mt-2 ml-4 inline-block text-sm font-medium text-brand underline"
            >
              Bulk SMS
            </Link>
          )}
          {(access.can("marketing.view") || access.can("contacts.view")) && (
            <Link
              href="/dashboard/marketing"
              className="mt-2 ml-4 inline-block text-sm font-medium text-brand underline"
            >
              Marketing and contacts
            </Link>
          )}
        </div>
        <div
          role="tablist"
          aria-label="View"
          className="inline-flex rounded-lg border border-line bg-surface p-1"
        >
          {(
            [
              ["pipeline", "Pipeline"],
              ["list", "List and totals"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                view === v ? "bg-brand text-on-brand" : "text-subtle"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {view === "pipeline" ? (
        <CrmPipeline token={token!} />
      ) : (
        <>
          {error && (
            <p role="alert" className="mt-4 text-sm text-red-600">
              {error}
            </p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {cards.map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-line bg-surface p-4"
              >
                <dt className="text-xs text-subtle">{label}</dt>
                <dd className="mt-1 text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>

          <div
            role="tablist"
            aria-label="Lead type"
            className="mt-8 flex flex-wrap gap-2"
          >
            {KINDS.map(([k, label]) => (
              <button
                key={k}
                role="tab"
                aria-selected={kind === k}
                onClick={() => setKind(k)}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${
                  kind === k
                    ? "border-brand bg-brand text-on-brand"
                    : "border-line bg-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {funnel && (
            <p className="mt-4 text-sm text-subtle">
              Pipeline:{" "}
              {STATUSES.map((s) => `${s} ${funnel.by_status[s] ?? 0}`).join(
                " · ",
              )}
              {funnel.total > 0 &&
                ` · conversion ${Math.round(((funnel.by_status.won ?? 0) / funnel.total) * 100)}%`}
            </p>
          )}

          <label className="mt-4 flex items-center gap-2 text-sm">
            Show
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-lg border border-line bg-surface px-2 py-1.5"
            >
              <option value="">All</option>
              <option value="due">Follow-up due</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-4 space-y-3">
            {rows.length === 0 && (
              <p className="text-subtle">Nothing here yet.</p>
            )}
            {rows.map((r) => (
              <LeadRow
                key={`${kind}-${r.id}`}
                row={r}
                kind={kind}
                token={token!}
                onSaved={reload}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function LeadRow({
  row,
  kind,
  token,
  onSaved,
}: {
  row: Row;
  kind: Kind;
  token: string;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState(row.status);
  const [notes, setNotes] = useState(row.notes ?? "");
  const [follow, setFollow] = useState(
    row.follow_up_at ? row.follow_up_at.slice(0, 10) : "",
  );
  const [msg, setMsg] = useState("");

  async function save() {
    try {
      await sendJSON(
        `/admin/crm/${kind}/${row.id}`,
        { status, notes: notes || null, follow_up_at: follow || null },
        { method: "PATCH", token },
      );
      setMsg("Saved");
      onSaved();
    } catch (e) {
      setMsg(asErrors(e).join(" "));
    }
  }

  const overdue =
    row.follow_up_at &&
    !["won", "lost"].includes(row.status) &&
    new Date(row.follow_up_at) <= new Date();

  return (
    <div className="grid gap-3 rounded-xl border border-line bg-surface p-4 md:grid-cols-[1.4fr_1fr]">
      <div className="min-w-0">
        <p className="font-semibold">
          {row.name}{" "}
          <a href={`tel:${row.phone}`} className="font-normal text-brand">
            {row.phone}
          </a>
          {row.email && (
            <span className="ml-2 text-sm text-subtle">{row.email}</span>
          )}
        </p>
        <p className="mt-1 text-xs text-subtle">
          {dt(row.created_at)}
          {row.source && ` · ${row.source}`}
          {row.role && ` · ${row.role}`}
          {row.employment && ` · ${row.employment}`}
          {row.listing && (
            <>
              {" · "}
              <Link href={`/listing/${row.listing.slug}`} className="underline">
                {row.listing.title}
              </Link>
            </>
          )}
        </p>
        {row.preferred_visit_at && (
          <p className="mt-1 text-sm font-medium text-brand">
            Wants to visit: {dt(row.preferred_visit_at)}
          </p>
        )}
        {row.message && (
          <p className="mt-2 text-sm break-words">{row.message}</p>
        )}
        {overdue && (
          <p className="mt-2 text-xs font-semibold text-red-600">
            Follow-up due
          </p>
        )}
      </div>
      <div className="grid gap-2 text-sm">
        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-1">
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded border border-line bg-surface px-2 py-1"
            >
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1">
            Follow up
            <input
              type="date"
              value={follow}
              onChange={(e) => setFollow(e.target.value)}
              className="rounded border border-line bg-surface px-2 py-1"
            />
          </label>
        </div>
        <label className="sr-only" htmlFor={`notes-${kind}-${row.id}`}>
          Notes
        </label>
        <textarea
          id={`notes-${kind}-${row.id}`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Notes from the call"
          className="rounded border border-line bg-surface px-2 py-1"
        />
        <div className="flex items-center gap-3">
          <button
            onClick={save}
            className="rounded-lg bg-brand px-4 py-1.5 font-semibold text-on-brand"
          >
            Save
          </button>
          {msg && (
            <span role="status" className="text-xs text-subtle">
              {msg}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
