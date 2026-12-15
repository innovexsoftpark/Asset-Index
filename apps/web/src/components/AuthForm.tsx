"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  clearSession,
  readSession,
  saveSession,
  sessionSnapshot,
  subscribeSession,
  type SessionUser,
} from "@/lib/session";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
const FIELD =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm";

type Errors = Record<string, string[]>;

async function post(path: string, body: unknown, token?: string) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw json;
  return json;
}

function parseUser(raw: string | null): SessionUser | null {
  try {
    return raw ? (JSON.parse(raw).user as SessionUser) : null;
  } catch {
    return null;
  }
}

/** Log in or create an account with email and password. */
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const raw = useSyncExternalStore(
    subscribeSession,
    sessionSnapshot,
    () => null,
  );
  const user = parseUser(raw);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    setBusy(true);
    setErrors({});
    try {
      const res =
        mode === "login"
          ? await post("/auth/login", { email: f.email, password: f.password })
          : await post("/auth/register", {
              name: f.name,
              email: f.email,
              phone: f.phone || null,
              password: f.password,
              password_confirmation: f.password_confirmation,
              role: f.role,
            });
      const u = (res.user?.data ?? res.user) as SessionUser;
      saveSession(res.token, u);
    } catch (err) {
      const x = err as { errors?: Errors; message?: string };
      setErrors(
        x.errors ?? {
          form: [
            x.message ?? "We could not reach the server. Please try again.",
          ],
        },
      );
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    const s = readSession();
    clearSession();
    if (s) await post("/auth/logout", {}, s.token).catch(() => undefined);
  }

  if (user) {
    return (
      <div
        role="status"
        className="grid gap-4 rounded-xl border border-brand bg-brand/10 p-6 text-sm"
      >
        <p>
          You are signed in as <strong>{user.name}</strong> ({user.email}).
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/account"
            className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-on-brand"
          >
            My account
          </Link>
          <Link
            href="/post-property"
            className="rounded-lg border border-line bg-surface px-5 py-2.5 font-semibold"
          >
            Post your property or car
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="rounded-lg border border-line bg-surface px-5 py-2.5 font-semibold"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const errorList = Object.values(errors).flat();

  return (
    <form onSubmit={submit} className="grid gap-4">
      {errorList.length > 0 && (
        <ul
          role="alert"
          className="list-disc rounded-lg border border-red-500/40 bg-red-500/10 p-3 pl-8 text-sm"
        >
          {errorList.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {mode === "register" && (
        <label className="flex flex-col gap-1 text-sm font-medium">
          Full name
          <input
            required
            name="name"
            autoComplete="name"
            maxLength={120}
            className={FIELD}
          />
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input
          required
          name="email"
          type="email"
          autoComplete="email"
          className={FIELD}
        />
      </label>
      {mode === "register" && (
        <>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Mobile number (optional)
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="01XXXXXXXXX"
              pattern="(\+?880|0)1[3-9][0-9]{8}"
              title="A Bangladeshi mobile number, e.g. 01712345678"
              className={FIELD}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            I want to
            <select name="role" defaultValue="buyer" className={FIELD}>
              <option value="buyer">Buy or rent</option>
              <option value="seller">
                Sell or rent out my own property or car
              </option>
              <option value="agent">List as an agent</option>
            </select>
          </label>
        </>
      )}
      <label className="flex flex-col gap-1 text-sm font-medium">
        Password
        <input
          required
          name="password"
          type="password"
          minLength={mode === "register" ? 8 : undefined}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className={FIELD}
        />
      </label>
      {mode === "register" && (
        <label className="flex flex-col gap-1 text-sm font-medium">
          Repeat password
          <input
            required
            name="password_confirmation"
            type="password"
            minLength={8}
            autoComplete="new-password"
            className={FIELD}
          />
        </label>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-on-brand disabled:opacity-60"
      >
        {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
      </button>
      <p className="text-center text-sm text-subtle">
        {mode === "login" ? (
          <>
            New to Asset Index?{" "}
            <Link href="/register" className="font-semibold text-brand">
              Create a free account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
