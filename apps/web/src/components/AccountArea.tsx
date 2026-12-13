"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ErrorList, Sent } from "@/components/FormStatus";
import { ListingCard } from "@/components/ListingCard";
import { formatBDT, type Listing, type ListingStatus } from "@/lib/api";
import { asErrors, FIELD, getJSON, PHONE_PROPS, sendJSON } from "@/lib/forms";
import { saveSession } from "@/lib/session";
import { useSession } from "@/lib/useSession";

const TABS = [
  ["listings", "My ads"],
  ["saved", "Saved ads"],
  ["messages", "Messages"],
  ["searches", "Saved searches"],
  ["profile", "Profile"],
] as const;
type Tab = (typeof TABS)[number][0];

const STATUS_LABEL: Record<ListingStatus, string> = {
  draft: "Draft",
  pending: "Waiting for review",
  published: "Live",
  rejected: "Not approved",
  sold: "Sold / rented",
  expired: "Expired",
};

const BUTTON =
  "rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold";

/** My account: the signed-in user's ads, saved ads, messages, saved searches and profile. */
export function AccountArea() {
  const session = useSession();
  const [tab, setTab] = useState<Tab>("listings");

  if (!session) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-2xl font-bold">My account</h1>
        <p className="mt-2 text-subtle">
          Please sign in to see your ads, saved ads and messages.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 font-semibold text-on-brand"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My account</h1>
          <p className="mt-1 text-sm text-subtle">
            Signed in as {session.user.name} ({session.user.email})
          </p>
        </div>
        <Link
          href="/post-property"
          className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand"
        >
          Post a new ad
        </Link>
      </div>
      <div
        role="tablist"
        aria-label="My account"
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
        {tab === "listings" && <MyListings token={session.token} />}
        {tab === "saved" && <SavedListings token={session.token} />}
        {tab === "messages" && <Messages token={session.token} />}
        {tab === "searches" && <SavedSearches token={session.token} />}
        {tab === "profile" && <Profile token={session.token} />}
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

function MyListings({ token }: { token: string }) {
  const { data, error, reload } = useLoad<{ data: Listing[] }>(
    "/me/listings",
    token,
  );
  const [errors, setErrors] = useState<string[]>([]);

  async function act(path: string, method: string, confirmText: string) {
    if (!window.confirm(confirmText)) return;
    setErrors([]);
    try {
      await sendJSON(path, undefined, { method, token });
      reload();
    } catch (e) {
      setErrors(asErrors(e));
    }
  }

  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (!data) return <p className="text-sm text-subtle">Loading…</p>;
  if (data.data.length === 0)
    return (
      <p className="text-subtle">
        You have not posted an ad yet.{" "}
        <Link href="/post-property" className="font-semibold text-brand">
          Post your first ad
        </Link>
        .
      </p>
    );

  return (
    <div className="grid gap-3">
      <ErrorList errors={errors} />
      <ul className="grid gap-3">
        {data.data.map((l) => (
          <li
            key={l.id}
            className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-surface p-4"
          >
            {l.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- photos come from the API's storage host
              <img
                src={l.cover_url}
                alt=""
                className="h-20 w-28 rounded-lg bg-muted object-contain"
              />
            ) : (
              <div className="flex h-20 w-28 items-center justify-center rounded-lg bg-muted text-xs text-subtle">
                No photo
              </div>
            )}
            <div className="min-w-0 flex-1">
              <span
                className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${l.status === "published" ? "bg-brand text-on-brand" : l.status === "rejected" ? "bg-red-500/15 text-red-800" : "bg-muted"}`}
              >
                {STATUS_LABEL[l.status ?? "pending"]}
              </span>
              <p className="mt-1 truncate font-semibold">{l.title}</p>
              <p className="text-sm text-subtle">
                {formatBDT(l.price)}
                {l.location && ` · ${l.location.name}`}
              </p>
              {l.status === "rejected" && l.rejection_reason && (
                <p className="mt-1 text-sm text-red-800">
                  Reason: {l.rejection_reason}. Edit the ad to send it again.
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {l.status === "published" && (
                <Link href={`/listing/${l.slug}`} className={BUTTON}>
                  View
                </Link>
              )}
              {l.status !== "sold" && (
                <Link href={`/account/listings/${l.slug}`} className={BUTTON}>
                  Edit & photos
                </Link>
              )}
              {l.status === "published" && (
                <button
                  type="button"
                  className={BUTTON}
                  onClick={() =>
                    act(
                      `/listings/${l.slug}/sold`,
                      "POST",
                      "Mark this ad as sold or rented? It will leave the search results.",
                    )
                  }
                >
                  Mark sold
                </button>
              )}
              <button
                type="button"
                className={`${BUTTON} text-red-700`}
                onClick={() =>
                  act(
                    `/listings/${l.slug}`,
                    "DELETE",
                    "Delete this ad? This cannot be undone.",
                  )
                }
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SavedListings({ token }: { token: string }) {
  const { data, error } = useLoad<{ data: Listing[] }>("/me/favorites", token);
  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (!data) return <p className="text-sm text-subtle">Loading…</p>;
  if (data.data.length === 0)
    return (
      <p className="text-subtle">
        No saved ads yet. Tap “Save” on any ad to keep it here.
      </p>
    );
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.data.map((l) => (
        <ListingCard key={l.id} listing={l} />
      ))}
    </div>
  );
}

interface Inquiry {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  preferred_visit_at: string | null;
  created_at: string;
  listing: { slug: string; title: string } | null;
}

function Messages({ token }: { token: string }) {
  const { data, error } = useLoad<{ data: Inquiry[] }>("/me/inquiries", token);
  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (!data) return <p className="text-sm text-subtle">Loading…</p>;
  if (data.data.length === 0)
    return (
      <p className="text-subtle">
        No messages yet. When a buyer writes about one of your ads, it shows
        here.
      </p>
    );
  const when = (iso: string) =>
    new Date(iso).toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  return (
    <ul className="grid gap-3">
      {data.data.map((m) => (
        <li key={m.id} className="rounded-xl border border-line bg-surface p-4">
          <p className="text-xs text-subtle">
            {when(m.created_at)}
            {m.listing && (
              <>
                {" · "}
                <Link href={`/listing/${m.listing.slug}`} className="underline">
                  {m.listing.title}
                </Link>
              </>
            )}
          </p>
          <p className="mt-1 font-semibold">{m.name}</p>
          <p className="text-sm">
            <a href={`tel:${m.phone}`} className="text-brand underline">
              {m.phone}
            </a>
            {m.email && (
              <>
                {" · "}
                <a href={`mailto:${m.email}`} className="underline">
                  {m.email}
                </a>
              </>
            )}
          </p>
          <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
          {m.preferred_visit_at && (
            <p className="mt-2 text-sm font-medium">
              Wants to visit: {when(m.preferred_visit_at)}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

interface SavedSearch {
  id: number;
  name: string;
  filters: Record<string, string | number>;
}

function SavedSearches({ token }: { token: string }) {
  const { data, error, reload } = useLoad<{ data: SavedSearch[] }>(
    "/me/saved-searches",
    token,
  );
  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (!data) return <p className="text-sm text-subtle">Loading…</p>;
  if (data.data.length === 0)
    return (
      <p className="text-subtle">
        No saved searches yet. On a search page, tap “Save this search”.
      </p>
    );
  return (
    <ul className="grid gap-3">
      {data.data.map((s) => {
        const qs = new URLSearchParams(
          Object.entries(s.filters).map(([k, v]) => [k, String(v)]),
        ).toString();
        return (
          <li
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4"
          >
            <Link href={`/search?${qs}`} className="font-semibold text-brand">
              {s.name}
            </Link>
            <button
              type="button"
              className={`${BUTTON} text-red-700`}
              onClick={async () => {
                await sendJSON(`/me/saved-searches/${s.id}`, undefined, {
                  method: "DELETE",
                  token,
                }).catch(() => undefined);
                reload();
              }}
            >
              Delete
            </button>
          </li>
        );
      })}
    </ul>
  );
}

interface Me {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
}

function Profile({ token }: { token: string }) {
  const { data } = useLoad<{ data: Me }>("/auth/me", token);
  const [errors, setErrors] = useState<string[]>([]);
  const [sent, setSent] = useState("");
  const [pwErrors, setPwErrors] = useState<string[]>([]);
  const [pwSent, setPwSent] = useState("");

  if (!data) return <p className="text-sm text-subtle">Loading…</p>;
  const me = data.data;

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setErrors([]);
    setSent("");
    try {
      const r = await sendJSON<{ data: Me }>(
        "/auth/me",
        {
          name: f.get("name"),
          phone: f.get("phone") || null,
          ...(me.role !== "admin" ? { role: f.get("role") } : {}),
        },
        { method: "PATCH", token },
      );
      saveSession(token, r.data);
      setSent("Your details are saved.");
    } catch (err) {
      setErrors(asErrors(err));
    }
  }

  async function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setPwErrors([]);
    setPwSent("");
    try {
      await sendJSON(
        "/auth/password",
        {
          current_password: f.get("current_password"),
          password: f.get("password"),
          password_confirmation: f.get("password_confirmation"),
        },
        { method: "PUT", token },
      );
      form.reset();
      setPwSent("Password changed. Other devices are signed out.");
    } catch (err) {
      setPwErrors(asErrors(err));
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <form onSubmit={saveProfile} className="grid content-start gap-3">
        <h2 className="text-lg font-semibold">Your details</h2>
        <ErrorList errors={errors} />
        {sent && <Sent>{sent}</Sent>}
        <label className="block text-sm font-medium">
          Name
          <input name="name" defaultValue={me.name} required maxLength={120} className={`${FIELD} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          Mobile number (optional)
          <input name="phone" defaultValue={me.phone ?? ""} {...PHONE_PROPS} className={`${FIELD} mt-1`} />
        </label>
        {me.role !== "admin" && (
          <label className="block text-sm font-medium">
            I am a
            <select name="role" defaultValue={me.role} className={`${FIELD} mt-1`}>
              <option value="buyer">Buyer or tenant</option>
              <option value="seller">Owner or seller</option>
              <option value="agent">Agent</option>
            </select>
          </label>
        )}
        <p className="text-sm text-subtle">Email: {me.email}</p>
        <button type="submit" className="justify-self-start rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand">
          Save
        </button>
      </form>
      <form onSubmit={savePassword} className="grid content-start gap-3">
        <h2 className="text-lg font-semibold">Change password</h2>
        <ErrorList errors={pwErrors} />
        {pwSent && <Sent>{pwSent}</Sent>}
        <label className="block text-sm font-medium">
          Current password
          <input name="current_password" type="password" autoComplete="current-password" required className={`${FIELD} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          New password (at least 8 characters)
          <input name="password" type="password" autoComplete="new-password" minLength={8} required className={`${FIELD} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          New password again
          <input name="password_confirmation" type="password" autoComplete="new-password" minLength={8} required className={`${FIELD} mt-1`} />
        </label>
        <button type="submit" className="justify-self-start rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-semibold">
          Change password
        </button>
      </form>
    </div>
  );
}
