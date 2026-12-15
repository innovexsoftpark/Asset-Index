"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ErrorList } from "@/components/FormStatus";
import { formatBDT, type Listing } from "@/lib/api";
import { asErrors, FIELD, getJSON, sendJSON } from "@/lib/forms";
import { useSession } from "@/lib/useSession";

const TABS = [
  ["pending", "To check"],
  ["published", "Live"],
  ["rejected", "Not approved"],
  ["reports", "Reports"],
  ["users", "Users"],
] as const;
type Tab = (typeof TABS)[number][0];

const BUTTON =
  "rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold";

/** Admin-only: check new ads before they go live, review reports, manage users. */
export function ModerationPanel() {
  const session = useSession();
  const [tab, setTab] = useState<Tab>("pending");

  if (!session || session.user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-2xl font-bold">Ads to check</h1>
        <p className="mt-2 text-subtle">
          This page is for the Asset Index team. Please{" "}
          <Link href="/login" className="font-semibold text-brand">
            sign in
          </Link>{" "}
          with an admin account.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className="text-sm">
        <Link href="/dashboard" className="text-brand underline">
          ← Sales dashboard
        </Link>
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">
        Ads and users
      </h1>
      <p className="mt-1 text-sm text-subtle">
        New and edited ads wait here until someone checks them.
      </p>
      <div
        role="tablist"
        aria-label="Moderation"
        className="mt-6 flex gap-1 overflow-x-auto border-b border-line"
      >
        {TABS.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === key ? "border-brand text-brand" : "border-transparent text-subtle"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-6">
        {tab === "reports" ? (
          <Reports token={session.token} />
        ) : tab === "users" ? (
          <Users token={session.token} />
        ) : (
          <Queue key={tab} status={tab} token={session.token} />
        )}
      </div>
    </div>
  );
}

function useLoad<T>(path: string, token: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    let alive = true;
    getJSON<T>(path, token).then(
      (d) => alive && (setData(d), setError("")),
      () => alive && setError("We could not load this. Please try again."),
    );
    return () => {
      alive = false;
    };
  }, [path, token, version]);
  return { data, error, reload };
}

function Queue({ status, token }: { status: string; token: string }) {
  const { data, error, reload } = useLoad<{ data: Listing[] }>(
    `/admin/listings?status=${status}`,
    token,
  );
  const [errors, setErrors] = useState<string[]>([]);

  async function decide(l: Listing, action: "approve" | "reject") {
    let reason: string | null = null;
    if (action === "reject") {
      reason = window.prompt(
        "Why is this ad not approved? The owner will see this.",
      );
      if (!reason) return;
    }
    setErrors([]);
    try {
      await sendJSON(
        `/admin/listings/${l.id}/${action}`,
        reason ? { reason } : {},
        { token },
      );
      reload();
    } catch (e) {
      setErrors(asErrors(e));
    }
  }

  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (!data) return <p className="text-sm text-subtle">Loading…</p>;
  if (data.data.length === 0)
    return <p className="text-subtle">Nothing here right now.</p>;

  return (
    <div className="grid gap-3">
      <ErrorList errors={errors} />
      <ul className="grid gap-4">
        {data.data.map((l) => (
          <li key={l.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap gap-4">
              <div className="flex gap-2 overflow-x-auto">
                {(l.media ?? []).slice(0, 4).map((m) => (
                  // eslint-disable-next-line @next/next/no-img-element -- photos come from the API's storage host
                  <img
                    key={m.id}
                    src={m.url}
                    alt=""
                    className="h-24 w-32 shrink-0 rounded-lg bg-muted object-contain"
                  />
                ))}
                {(l.media ?? []).length === 0 && (
                  <div className="flex h-24 w-32 items-center justify-center rounded-lg bg-muted text-xs text-subtle">
                    No photos
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-wide text-brand">
                  {l.vertical === "car" ? "Car" : `Property · ${l.purpose}`}
                  {l.open_reports ? ` · ${l.open_reports} open report(s)` : ""}
                </p>
                <p className="font-semibold">{l.title}</p>
                <p className="text-sm">
                  {formatBDT(l.price)}
                  {l.location && ` · ${l.location.name}`}
                </p>
                {l.seller && (
                  <p className="mt-1 text-sm text-subtle">
                    By {l.seller.name} · {l.seller.email}
                    {l.seller.phone && ` · ${l.seller.phone}`}
                  </p>
                )}
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-subtle">
                    Description
                  </summary>
                  <p className="mt-1 whitespace-pre-line">{l.description}</p>
                </details>
                {l.rejection_reason && (
                  <p className="mt-1 text-sm text-red-800">
                    Reason given: {l.rejection_reason}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(status === "pending" || status === "rejected") && (
                <button
                  type="button"
                  onClick={() => decide(l, "approve")}
                  className="rounded-lg bg-brand px-4 py-1.5 text-sm font-semibold text-on-brand"
                >
                  Approve
                </button>
              )}
              {(status === "pending" || status === "published") && (
                <button
                  type="button"
                  onClick={() => decide(l, "reject")}
                  className={`${BUTTON} text-red-700`}
                >
                  {status === "published" ? "Take down" : "Reject"}
                </button>
              )}
              {status === "published" && (
                <Link href={`/listing/${l.slug}`} className={BUTTON}>
                  View
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface Report {
  id: number;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
  listing: { id: number; slug: string; title: string; status: string } | null;
  user: { name: string; email: string } | null;
}

function Reports({ token }: { token: string }) {
  const { data, error, reload } = useLoad<{ data: Report[] }>(
    "/admin/reports",
    token,
  );
  async function close(id: number, status: "resolved" | "dismissed") {
    await sendJSON(`/admin/reports/${id}`, { status }, { method: "PATCH", token }).catch(
      () => undefined,
    );
    reload();
  }
  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (!data) return <p className="text-sm text-subtle">Loading…</p>;
  if (data.data.length === 0)
    return <p className="text-subtle">No open reports.</p>;
  return (
    <ul className="grid gap-3">
      {data.data.map((r) => (
        <li key={r.id} className="rounded-xl border border-line bg-surface p-4 text-sm">
          <p className="font-semibold">
            {r.reason.replace("_", " ")}
            {r.listing && (
              <>
                {" · "}
                <Link href={`/listing/${r.listing.slug}`} className="text-brand underline">
                  {r.listing.title}
                </Link>{" "}
                ({r.listing.status})
              </>
            )}
          </p>
          {r.details && <p className="mt-1 whitespace-pre-line">{r.details}</p>}
          <p className="mt-1 text-subtle">
            From {r.user ? `${r.user.name} (${r.user.email})` : "a visitor"} ·{" "}
            {new Date(r.created_at).toLocaleDateString("en-GB")}
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" className={BUTTON} onClick={() => close(r.id, "resolved")}>
              Dealt with
            </button>
            <button type="button" className={BUTTON} onClick={() => close(r.id, "dismissed")}>
              Dismiss
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  status: string;
  listings_count: number;
}

function Users({ token }: { token: string }) {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const { data, error, reload } = useLoad<{ data: User[] }>(
    `/admin/users${term ? `?q=${encodeURIComponent(term)}` : ""}`,
    token,
  );
  const [errors, setErrors] = useState<string[]>([]);

  async function change(u: User, body: Partial<User>) {
    setErrors([]);
    try {
      await sendJSON(`/admin/users/${u.id}`, body, { method: "PATCH", token });
      reload();
    } catch (e) {
      setErrors(asErrors(e));
    }
  }

  return (
    <div className="grid gap-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setTerm(q);
        }}
        className="flex max-w-md gap-2"
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name, email or phone"
          aria-label="Find a user"
          className={FIELD}
        />
        <button type="submit" className={BUTTON}>
          Find
        </button>
      </form>
      <ErrorList errors={errors} />
      {error && <p className="text-sm text-red-700">{error}</p>}
      {!data ? (
        <p className="text-sm text-subtle">Loading…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-subtle">
              <tr>
                <th className="p-2">Name</th>
                <th className="p-2">Email / phone</th>
                <th className="p-2">Ads</th>
                <th className="p-2">Role</th>
                <th className="p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="p-2 font-medium">{u.name}</td>
                  <td className="p-2">
                    {u.email}
                    {u.phone && <div className="text-subtle">{u.phone}</div>}
                  </td>
                  <td className="p-2">{u.listings_count}</td>
                  <td className="p-2">
                    <select
                      value={u.role}
                      aria-label={`Role of ${u.name}`}
                      onChange={(e) => change(u, { role: e.target.value })}
                      className="rounded border border-line bg-surface px-2 py-1"
                    >
                      {["buyer", "seller", "agent", "admin"].map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-2">
                    <button
                      type="button"
                      className={`${BUTTON} ${u.status === "active" ? "text-red-700" : ""}`}
                      onClick={() =>
                        change(u, {
                          status: u.status === "active" ? "suspended" : "active",
                        })
                      }
                    >
                      {u.status === "active" ? "Suspend" : "Re-activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
