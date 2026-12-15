"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getJSON, sendJSON } from "@/lib/forms";
import { useSession } from "@/lib/useSession";

/** Heart button: saves the listing to the signed-in user's list. */
export function FavoriteButton({ slug }: { slug: string }) {
  const session = useSession();
  const token = session?.token;
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    getJSON<{ data: string[] }>("/me/favorites/slugs", token)
      .then((r) => setSaved(r.data.includes(slug)))
      .catch(() => undefined);
  }, [slug, token]);

  const cls =
    "inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold";

  if (!token) {
    return (
      <Link href="/login" className={cls}>
        <Heart filled={false} /> Sign in to save
      </Link>
    );
  }

  async function toggle() {
    setBusy(true);
    try {
      await sendJSON(`/listings/${slug}/favorite`, undefined, {
        method: saved ? "DELETE" : "POST",
        token,
      });
      setSaved(!saved);
    } catch {
      // Leave the heart as it was; the visitor can try again.
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      className={cls}
    >
      <Heart filled={saved} /> {saved ? "Saved" : "Save"}
    </button>
  );
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      className={filled ? "text-red-600" : ""}
    >
      <path d="M12 21s-7.5-4.6-9.5-9.2C1 8.4 3.2 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5 18.8 5 21 8.4 19.5 11.8 17.5 16.4 12 21 12 21z" />
    </svg>
  );
}
