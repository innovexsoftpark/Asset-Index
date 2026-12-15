"use client";

import { useState } from "react";
import { asErrors, sendJSON } from "@/lib/forms";
import { trackConversion } from "@/lib/track";

/** Footer sign-up for new listings and guides. Styled for the dark footer. */
export function NewsletterForm() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get("email");
    setState("busy");
    try {
      const res = await sendJSON("/newsletter", { email });
      trackConversion("newsletter_signup");
      setMsg(res.message ?? "You are subscribed.");
      setState("done");
    } catch (err) {
      setMsg(asErrors(err).join(" "));
      setState("idle");
    }
  }

  return (
    <div>
      <h2 className="text-xs font-semibold tracking-[0.12em] text-white uppercase">
        Newsletter
      </h2>
      <p className="mt-3 text-sm">
        New listings, price guides and buying tips, about twice a month.
      </p>
      {state === "done" ? (
        <p role="status" className="mt-3 text-sm font-semibold text-[#7fd65f]">
          {msg}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-3 flex max-w-sm gap-2">
          <label htmlFor="nl-email" className="sr-only">
            Email address
          </label>
          <input
            id="nl-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="min-w-0 flex-1 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-[#8a978f]"
          />
          <button
            type="submit"
            disabled={state === "busy"}
            className="rounded-lg bg-[#237a18] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2c9420] disabled:opacity-60"
          >
            Subscribe
          </button>
        </form>
      )}
      {state === "idle" && msg && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {msg}
        </p>
      )}
    </div>
  );
}
