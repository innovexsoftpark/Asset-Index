"use client";

import { useState } from "react";
import { ErrorList, Sent } from "@/components/FormStatus";
import { FIELD, PHONE_PROPS, asErrors, sendJSON } from "@/lib/forms";
import { trackConversion } from "@/lib/track";

/** General enquiry on the About page. Saved as a "contact" lead in the CRM. */
export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setErrors([]);
    try {
      const res = await sendJSON("/leads", {
        source: "contact",
        name: f.get("name"),
        phone: f.get("phone"),
        email: f.get("email") || null,
        message: f.get("message") || null,
      });
      trackConversion("contact_lead");
      setDone(res.message ?? "Thanks. Our team will call you.");
    } catch (err) {
      setErrors(asErrors(err));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <Sent>{done} We usually reply within one working day.</Sent>;

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <ErrorList errors={errors} />
      <label className="flex flex-col gap-1 text-sm font-medium">
        Your name
        <input required name="name" autoComplete="name" className={FIELD} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Mobile number
        <input required name="phone" {...PHONE_PROPS} className={FIELD} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">
        Email (optional)
        <input
          name="email"
          type="email"
          autoComplete="email"
          className={FIELD}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">
        How can we help?
        <textarea required name="message" rows={4} className={FIELD} />
      </label>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-on-brand disabled:opacity-60"
        >
          {busy ? "Sending…" : "Send message"}
        </button>
      </div>
    </form>
  );
}
