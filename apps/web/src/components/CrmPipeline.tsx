"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { asErrors, sendJSON } from "@/lib/forms";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

// Pipeline stages, in order, with the colour of the bar on top of each column.
const STAGES = [
  { key: "new", label: "New", bar: "bg-sky-500" },
  { key: "contacted", label: "Contacted", bar: "bg-indigo-500" },
  { key: "qualified", label: "Qualified", bar: "bg-violet-500" },
  { key: "visit", label: "Visit booked", bar: "bg-amber-500" },
  { key: "negotiation", label: "Negotiation", bar: "bg-orange-500" },
  { key: "won", label: "Won", bar: "bg-emerald-600" },
  { key: "lost", label: "Lost", bar: "bg-zinc-400" },
] as const;

const ACTIVITY_TYPES = [
  ["note", "Note"],
  ["call", "Call"],
  ["whatsapp", "WhatsApp"],
  ["email", "Email"],
  ["meeting", "Meeting"],
] as const;

interface Card {
  kind: "leads" | "inquiries" | "home-loans";
  id: number;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  source: string;
  listing: { slug: string; title: string } | null;
  preferred_visit_at: string | null;
  stage: string;
  value: number | null;
  deal_value: number | null;
  assigned_to: number | null;
  follow_up_at: string | null;
  overdue: boolean;
  notes: string | null;
  created_at: string;
  last_activity_at: string | null;
  activity_count: number;
  score: number;
  score_reasons: string[];
}

interface Board {
  stages: { key: string; count: number; value: number }[];
  cards: Card[];
  team: { id: number; name: string }[];
}

interface Activity {
  id: number;
  type: string;
  body: string | null;
  created_at: string;
  user: { id: number; name: string } | null;
}

/** ৳ in lakh / crore, the way amounts are read in Bangladesh. */
function bdt(n: number) {
  const t = (x: number) => Number(x.toFixed(2)).toString();
  if (n >= 10_000_000) return `৳${t(n / 10_000_000)} Cr`;
  if (n >= 100_000) return `৳${t(n / 100_000)} Lakh`;
  return `৳${n.toLocaleString("en-IN")}`;
}

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const ago = (iso: string) => {
  const h = (Date.now() - new Date(iso).getTime()) / 36e5;
  if (h < 1) return "just now";
  if (h < 24) return `${Math.floor(h)}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

function heat(score: number) {
  if (score >= 60)
    return { label: "Hot", cls: "bg-red-50 text-red-700 ring-red-200" };
  if (score >= 35)
    return { label: "Warm", cls: "bg-amber-50 text-amber-800 ring-amber-200" };
  return { label: "Cold", cls: "bg-slate-100 text-slate-600 ring-slate-200" };
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Kanban board of every lead, with a detail panel for working each one. */
export function CrmPipeline({ token }: { token: string }) {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [owner, setOwner] = useState("all");
  const [source, setSource] = useState("all");
  const [open, setOpen] = useState<Card | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    fetch(`${API}/admin/crm/pipeline`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((b: Board) => {
        if (!alive) return;
        setBoard(b);
        setError("");
        // Keep the open panel in step with fresh data.
        setOpen((o) =>
          o
            ? (b.cards.find((c) => c.kind === o.kind && c.id === o.id) ?? null)
            : o,
        );
      })
      .catch(() => alive && setError("Could not load the pipeline."));
    return () => {
      alive = false;
    };
  }, [token, version]);

  const cards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (board?.cards ?? []).filter(
      (c) =>
        (!q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          (c.email ?? "").toLowerCase().includes(q)) &&
        (owner === "all" ||
          (owner === "none"
            ? !c.assigned_to
            : String(c.assigned_to) === owner)) &&
        (source === "all" || c.source === source),
    );
  }, [board, query, owner, source]);

  const sources = useMemo(
    () => [...new Set((board?.cards ?? []).map((c) => c.source))].sort(),
    [board],
  );
  const teamName = (id: number | null) =>
    board?.team.find((t) => t.id === id)?.name ?? null;

  async function move(card: Card, stage: string) {
    if (card.stage === stage) return;
    // Optimistic: move the card now, then confirm with the server.
    setBoard((b) =>
      b
        ? {
            ...b,
            cards: b.cards.map((c) =>
              c.kind === card.kind && c.id === card.id ? { ...c, stage } : c,
            ),
          }
        : b,
    );
    try {
      await sendJSON(
        `/admin/crm/${card.kind}/${card.id}`,
        { status: stage },
        { method: "PATCH", token },
      );
    } catch {
      setError("Could not move the lead. Please try again.");
    }
    reload();
  }

  // Headline numbers, from the cards currently on the board.
  const all = board?.cards ?? [];
  const openCards = all.filter((c) => !["won", "lost"].includes(c.stage));
  const won = all.filter((c) => c.stage === "won");
  const lost = all.filter((c) => c.stage === "lost");
  const sum = (xs: Card[]) => xs.reduce((a, c) => a + (c.value ?? 0), 0);
  const kpis: [string, string, string][] = [
    ["Open leads", String(openCards.length), "Not yet won or lost"],
    ["Open pipeline value", bdt(sum(openCards)), "Sum of known deal values"],
    [
      "Won (90 days)",
      bdt(sum(won)),
      `${won.length} ${won.length === 1 ? "deal" : "deals"}`,
    ],
    [
      "Win rate",
      won.length + lost.length
        ? `${Math.round((won.length / (won.length + lost.length)) * 100)}%`
        : "–",
      "Won ÷ (won + lost), 90 days",
    ],
    [
      "Follow-ups overdue",
      String(openCards.filter((c) => c.overdue).length),
      "Past their follow-up date",
    ],
  ];

  return (
    <section aria-label="Sales pipeline" className="mt-6">
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {kpis.map(([label, value, hint]) => (
          <div
            key={label}
            className="rounded-xl border border-line bg-surface p-4"
          >
            <dt className="text-xs font-medium text-subtle">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tracking-tight">
              {value}
            </dd>
            <dd className="mt-0.5 text-[11px] text-subtle">{hint}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-56">
          <span className="sr-only">Search leads</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone or email"
            className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
          />
        </label>
        <label className="text-sm">
          <span className="sr-only">Owner</span>
          <select
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            className="h-10 rounded-lg border border-line bg-surface px-2"
          >
            <option value="all">All owners</option>
            <option value="none">Unassigned</option>
            {board?.team.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="sr-only">Source</span>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="h-10 rounded-lg border border-line bg-surface px-2"
          >
            <option value="all">All sources</option>
            {sources.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-3 text-xs text-subtle">
        Drag a card to another column to change its stage, or open it to log a
        call, add a note or set a deal value. The Hot / Warm / Cold score is
        worked out from the lead&apos;s own details; open a card to see why.
      </p>

      <div className="mt-3 overflow-x-auto pb-3">
        <div className="grid auto-cols-[16.5rem] grid-flow-col gap-3">
          {STAGES.map((st) => {
            const inStage = cards.filter((c) => c.stage === st.key);
            const total = sum(inStage);
            return (
              <div
                key={st.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(st.key);
                }}
                onDragLeave={() => setDragging(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(null);
                  const [kind, id] = e.dataTransfer
                    .getData("text/plain")
                    .split(":");
                  const card = all.find(
                    (c) => c.kind === kind && String(c.id) === id,
                  );
                  if (card) move(card, st.key);
                }}
                className={`flex min-h-[24rem] flex-col rounded-xl border bg-muted/60 ${
                  dragging === st.key
                    ? "border-brand ring-2 ring-brand/30"
                    : "border-line"
                }`}
              >
                <div className={`h-1 rounded-t-xl ${st.bar}`} />
                <div className="flex items-baseline justify-between gap-2 px-3 pt-3 pb-2">
                  <h3 className="text-sm font-semibold">
                    {st.label}{" "}
                    <span className="ml-1 rounded-full bg-surface px-1.5 py-0.5 text-xs font-medium text-subtle">
                      {inStage.length}
                    </span>
                  </h3>
                  <span className="text-xs font-medium text-subtle">
                    {total ? bdt(total) : ""}
                  </span>
                </div>
                <ul className="flex flex-1 flex-col gap-2 px-2 pb-2">
                  {inStage.map((c) => (
                    <li key={`${c.kind}-${c.id}`}>
                      <LeadCard
                        card={c}
                        owner={teamName(c.assigned_to)}
                        onOpen={() => setOpen(c)}
                      />
                    </li>
                  ))}
                  {inStage.length === 0 && (
                    <li className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-xs text-subtle">
                      No leads
                    </li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {open && board && (
        <LeadPanel
          key={`${open.kind}-${open.id}`}
          card={open}
          team={board.team}
          token={token}
          onClose={() => setOpen(null)}
          onSaved={reload}
        />
      )}
    </section>
  );
}

function LeadCard({
  card,
  owner,
  onOpen,
}: {
  card: Card;
  owner: string | null;
  onOpen: () => void;
}) {
  const h = heat(card.score);
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) =>
        e.dataTransfer.setData("text/plain", `${card.kind}:${card.id}`)
      }
      onClick={onOpen}
      className="w-full cursor-grab rounded-lg border border-line bg-surface p-3 text-left shadow-sm transition hover:border-brand/50 hover:shadow active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-semibold">{card.name}</p>
        <span
          title={`Score ${card.score}/100`}
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${h.cls}`}
        >
          {h.label} {card.score}
        </span>
      </div>
      <p className="mt-0.5 truncate text-xs text-subtle">
        {card.source}
        {card.listing ? ` · ${card.listing.title}` : ""}
      </p>
      {card.value ? (
        <p className="mt-2 text-sm font-semibold">{bdt(card.value)}</p>
      ) : null}
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-subtle">
        <span className={card.overdue ? "font-semibold text-red-600" : ""}>
          {card.follow_up_at
            ? `${card.overdue ? "Overdue " : "Follow up "}${day(card.follow_up_at)}`
            : `Added ${ago(card.created_at)}`}
        </span>
        {owner ? (
          <span
            title={owner}
            className="grid h-6 w-6 place-items-center rounded-full bg-brand text-[10px] font-bold text-on-brand"
          >
            {initials(owner)}
          </span>
        ) : (
          <span className="italic">Unassigned</span>
        )}
      </div>
    </button>
  );
}

function LeadPanel({
  card,
  team,
  token,
  onClose,
  onSaved,
}: {
  card: Card;
  team: Board["team"];
  token: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [stage, setStage] = useState(card.stage);
  const [value, setValue] = useState(
    card.deal_value ? String(card.deal_value) : "",
  );
  const [assigned, setAssigned] = useState(
    card.assigned_to ? String(card.assigned_to) : "",
  );
  const [follow, setFollow] = useState(
    card.follow_up_at ? card.follow_up_at.slice(0, 10) : "",
  );
  const [msg, setMsg] = useState("");
  const [log, setLog] = useState<Activity[]>([]);
  const [type, setType] = useState<string>("call");
  const [body, setBody] = useState("");
  const [logVersion, setLogVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch(`${API}/admin/crm/${card.kind}/${card.id}/activities`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((a: Activity[]) => alive && setLog(a));
    return () => {
      alive = false;
    };
  }, [card.kind, card.id, token, logVersion]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function save() {
    try {
      await sendJSON(
        `/admin/crm/${card.kind}/${card.id}`,
        {
          status: stage,
          deal_value: value ? Number(value) : null,
          assigned_to: assigned ? Number(assigned) : null,
          follow_up_at: follow || null,
        },
        { method: "PATCH", token },
      );
      setMsg("Saved");
      onSaved();
      setLogVersion((v) => v + 1);
    } catch (e) {
      setMsg(asErrors(e).join(" "));
    }
  }

  async function addActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    try {
      await sendJSON(
        `/admin/crm/${card.kind}/${card.id}/activities`,
        { type, body },
        { token },
      );
      setBody("");
      setLogVersion((v) => v + 1);
      onSaved();
    } catch (err) {
      setMsg(asErrors(err).join(" "));
    }
  }

  const h = heat(card.score);
  const wa = card.phone.replace(/\D/g, "").replace(/^0/, "880");

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Lead: ${card.name}`}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/30"
      />
      <div className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-surface shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-surface px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-subtle">{card.source}</p>
            <h2 className="truncate text-lg font-semibold">{card.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line px-2.5 py-1 text-sm"
          >
            Close
          </button>
        </div>

        <div className="space-y-6 px-5 py-5">
          <div className="flex flex-wrap gap-2 text-sm">
            <a
              href={`tel:${card.phone}`}
              className="rounded-lg border border-line px-3 py-1.5 font-medium"
            >
              Call {card.phone}
            </a>
            <a
              href={`https://wa.me/${wa}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-line px-3 py-1.5 font-medium"
            >
              WhatsApp
            </a>
            {card.email && (
              <a
                href={`mailto:${card.email}`}
                className="rounded-lg border border-line px-3 py-1.5 font-medium"
              >
                Email
              </a>
            )}
          </div>

          {(card.message || card.listing || card.preferred_visit_at) && (
            <div className="rounded-lg bg-muted p-3 text-sm">
              {card.listing && (
                <p>
                  About{" "}
                  <Link
                    href={`/listing/${card.listing.slug}`}
                    className="font-medium underline"
                  >
                    {card.listing.title}
                  </Link>
                </p>
              )}
              {card.preferred_visit_at && (
                <p className="font-medium text-brand">
                  Wants to visit{" "}
                  {new Date(card.preferred_visit_at).toLocaleString("en-GB", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              )}
              {card.message && (
                <p className="mt-1 break-words">{card.message}</p>
              )}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold tracking-wide text-subtle uppercase">
              Stage
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {STAGES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={stage === s.key}
                  onClick={() => setStage(s.key)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    stage === s.key
                      ? "border-brand bg-brand text-on-brand"
                      : "border-line"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <label className="col-span-2 grid gap-1">
              <span className="text-xs font-semibold text-subtle">
                Deal value (৳)
              </span>
              <input
                inputMode="numeric"
                value={value}
                onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))}
                placeholder={card.value ? String(card.value) : "e.g. 6500000"}
                className="h-10 rounded-lg border border-line bg-surface px-3"
              />
            </label>
            <label className="grid gap-1">
              <span className="text-xs font-semibold text-subtle">Owner</span>
              <select
                value={assigned}
                onChange={(e) => setAssigned(e.target.value)}
                className="h-10 rounded-lg border border-line bg-surface px-2"
              >
                <option value="">Unassigned</option>
                {team.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1">
              <span className="text-xs font-semibold text-subtle">
                Follow up on
              </span>
              <input
                type="date"
                value={follow}
                onChange={(e) => setFollow(e.target.value)}
                className="h-10 rounded-lg border border-line bg-surface px-2"
              />
            </label>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={save}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand"
            >
              Save changes
            </button>
            {msg && (
              <span role="status" className="text-xs text-subtle">
                {msg}
              </span>
            )}
          </div>

          <div className="rounded-lg border border-line p-3">
            <p className="text-sm font-semibold">
              Lead score{" "}
              <span
                className={`ml-1 rounded-full px-2 py-0.5 text-xs ring-1 ${h.cls}`}
              >
                {h.label} {card.score}/100
              </span>
            </p>
            <ul className="mt-2 space-y-0.5 text-xs text-subtle">
              {card.score_reasons.length ? (
                card.score_reasons.map((r) => <li key={r}>{r}</li>)
              ) : (
                <li>No signals yet</li>
              )}
            </ul>
          </div>

          <form onSubmit={addActivity} className="grid gap-2">
            <p className="text-xs font-semibold tracking-wide text-subtle uppercase">
              Log activity
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ACTIVITY_TYPES.map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={type === k}
                  onClick={() => setType(k)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    type === k
                      ? "border-foreground bg-foreground text-background"
                      : "border-line"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="sr-only" htmlFor="activity-body">
              What happened
            </label>
            <textarea
              id="activity-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              placeholder="What happened, and what is the next step?"
              className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="justify-self-start rounded-lg border border-line px-4 py-1.5 text-sm font-semibold"
            >
              Add to history
            </button>
          </form>

          <div>
            <p className="text-xs font-semibold tracking-wide text-subtle uppercase">
              History
            </p>
            <ol className="mt-3 space-y-3 border-l border-line pl-4">
              {log.map((a) => (
                <li key={a.id} className="relative text-sm">
                  <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full bg-brand" />
                  <p className="text-xs text-subtle">
                    <span className="font-semibold text-foreground capitalize">
                      {a.type === "stage"
                        ? "Stage"
                        : a.type === "assign"
                          ? "Owner"
                          : a.type}
                    </span>{" "}
                    · {a.user?.name ?? "System"} · {ago(a.created_at)}
                  </p>
                  {a.body && <p className="mt-0.5 break-words">{a.body}</p>}
                </li>
              ))}
              <li className="relative text-sm">
                <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full bg-line" />
                <p className="text-xs text-subtle">
                  Lead came in ·{" "}
                  {new Date(card.created_at).toLocaleString("en-GB", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
