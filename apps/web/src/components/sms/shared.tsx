"use client";

// Shared pieces of the Bulk SMS back office: API calls, language, small UI parts.

import { createContext, useContext, useEffect, useState } from "react";
import { asErrors, sendJSON } from "@/lib/forms";
import { BN } from "./bn";

export const API =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
export const BASE = "/admin/sms";

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

/* ---------- language ---------- */

export type Lang = "en" | "bn";
const LangContext = createContext<Lang>("en");
export const LangProvider = LangContext.Provider;

/** Translates an English UI string. Unknown strings stay in English. */
export function useT() {
  const lang = useContext(LangContext);
  return (s: string, vars?: Record<string, string | number>) => {
    let out = lang === "bn" ? (BN[s] ?? s) : s;
    for (const [k, v] of Object.entries(vars ?? {})) {
      out = out.replace(`{${k}}`, fmtNum(v, lang));
    }
    return out;
  };
}

export function useLang() {
  return useContext(LangContext);
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export function fmtNum(v: string | number, lang: Lang): string {
  const s =
    typeof v === "number" ? v.toLocaleString("en-IN") : String(v ?? "");
  return lang === "bn" ? s.replace(/\d/g, (d) => BN_DIGITS[+d]) : s;
}

/** Taka with two decimals; "—" when the cost is unknown. */
export function fmtTk(v: number | string | null | undefined, lang: Lang) {
  if (v === null || v === undefined || v === "") return "—";
  const n = Number(v);
  return `৳ ${fmtNum(n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 4 }), lang)}`;
}

export function fmtDate(v: string | null | undefined, lang: Lang) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/* ---------- API ---------- */

export function useGet<T>(token: string, path: string | null, version = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!path) return;
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shows the spinner for this request
    setLoading(true);
    fetch(`${API}${path}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => {
        if (!alive) return;
        setData(j as T);
        setError("");
      })
      .catch((status) => {
        if (!alive) return;
        setError(
          status === 403
            ? "Your role does not allow this."
            : "Could not load this. Is the API running?",
        );
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [token, path, version]);
  return { data, error, loading };
}

/** JSON request; throws a list of messages on failure (see asErrors). */
export function call<T = unknown>(
  token: string,
  path: string,
  body?: unknown,
  method = "POST",
) {
  return sendJSON<T>(`${BASE}${path}`, body, { method, token });
}

/** Multipart upload (CSV/XLSX import). */
export async function upload<T>(token: string, path: string, form: FormData) {
  let res: Response;
  try {
    res = await fetch(`${API}${BASE}${path}`, {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    throw ["We could not reach the server. Please try again."];
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errs = json.errors as Record<string, string[]> | undefined;
    throw errs ? Object.values(errs).flat() : [json.message ?? "Upload failed."];
  }
  return json as T;
}

/** Downloads a file the API streams (CSV/XLSX) with the staff token. */
export async function download(token: string, path: string, filename: string) {
  const res = await fetch(`${API}${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw ["The download failed. Please try again."];
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export { asErrors };

export function qs(params: Record<string, string | number | undefined | null>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

/* ---------- labels ---------- */

export const CATEGORIES = [
  "customer",
  "property_buyer",
  "land_buyer",
  "plot_buyer",
  "flat_buyer",
  "house_buyer",
  "car_buyer",
  "car_seller",
  "property_owner",
  "car_dealer",
  "agent",
  "b2b_partner",
  "investor",
  "employee",
  "other",
] as const;
export const INTERESTS = [
  "land",
  "plot",
  "flat",
  "house",
  "commercial",
  "car",
] as const;

/** "property_buyer" -> "Property buyer" */
export function humanize(key: string | null | undefined) {
  if (!key) return "—";
  const s = key.replace(/[._]/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ---------- small UI parts ---------- */

export const BTN =
  "inline-flex items-center justify-center gap-1 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand disabled:opacity-50";
export const BTN2 =
  "inline-flex items-center justify-center gap-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium disabled:opacity-50";
export const BTN_DANGER =
  "inline-flex items-center justify-center rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50 dark:border-red-800 dark:text-red-400";
export const CARD = "rounded-xl border border-line bg-surface p-4 sm:p-5";
export const LABEL = "block text-xs font-medium text-subtle";
export const TH =
  "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-subtle";
export const TD = "px-3 py-2 align-top";

export function Errors({ list }: { list: string[] }) {
  const t = useT();
  return list.length ? (
    <ul role="alert" className="mt-2 space-y-1 text-sm text-red-600">
      {list.map((e) => (
        <li key={e}>{t(e)}</li>
      ))}
    </ul>
  ) : null;
}

export function Notice({ text }: { text: string }) {
  return text ? (
    <p role="status" className="mt-2 text-sm text-brand">
      {text}
    </p>
  ) : null;
}

export function LoadError({ error }: { error: string }) {
  const t = useT();
  return error ? (
    <p role="alert" className="text-sm text-red-600">
      {t(error)}
    </p>
  ) : null;
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className={CARD}>
      <p className="text-xs font-medium text-subtle">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
    </div>
  );
}

const STATUS_TONE: Record<string, string> = {
  delivered: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  sent: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  completed: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  approved: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  granted: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  rejected: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  revoked: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  cancelled: "bg-muted text-subtle",
  pending_approval:
    "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300",
  scheduled: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-300",
  sending: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-300",
  queued: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-300",
  paused: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300",
  demo: "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-300",
};

export function Badge({ status }: { status: string }) {
  const t = useT();
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${
        STATUS_TONE[status] ?? "bg-muted text-subtle"
      }`}
    >
      {t(humanize(status))}
    </span>
  );
}

export function Pager({
  page,
  last,
  total,
  onPage,
}: {
  page: number;
  last: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const t = useT();
  if (last <= 1) return null;
  return (
    <div className="mt-3 flex items-center justify-between text-sm">
      <span className="text-subtle">
        {t("Page {page} of {last} · {total} rows", { page, last, total })}
      </span>
      <span className="flex gap-2">
        <button
          className={BTN2}
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
        >
          {t("Previous")}
        </button>
        <button
          className={BTN2}
          disabled={page >= last}
          onClick={() => onPage(page + 1)}
        >
          {t("Next")}
        </button>
      </span>
    </div>
  );
}

/** A table that scrolls sideways inside itself on a phone. */
export function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full min-w-[40rem] text-sm">{children}</table>
    </div>
  );
}
