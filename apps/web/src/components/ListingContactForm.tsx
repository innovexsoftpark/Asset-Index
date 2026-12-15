"use client";

import { useState } from "react";
import { ErrorList, Sent } from "@/components/FormStatus";
import { FIELD, PHONE_PROPS, asErrors, sendJSON } from "@/lib/forms";
import { trackConversion } from "@/lib/track";

/**
 * Message the seller, or ask to visit at a preferred date and time.
 * Saved as an inquiry; our team confirms visits by phone.
 */
export function ListingContactForm({
  slug,
  isCar,
}: {
  slug: string;
  isCar: boolean;
}) {
  const [visit, setVisit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const date = String(f.get("visit_date") ?? "");
    const time = String(f.get("visit_time") ?? "");
    setBusy(true);
    setErrors([]);
    try {
      const res = await sendJSON(
        `/listings/${encodeURIComponent(slug)}/inquiries`,
        {
          name: f.get("name"),
          phone: f.get("phone"),
          email: f.get("email") || null,
          message: f.get("message"),
          preferred_visit_at:
            visit && date
              ? new Date(`${date}T${time || "11:00"}`).toISOString()
              : null,
        },
      );
      trackConversion(visit ? "visit_request" : "listing_message");
      setDone(res.message ?? "Your message was sent.");
    } catch (err) {
      setErrors(asErrors(err));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <Sent>{done}</Sent>;

  const thing = isCar ? "car" : "property";
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div
        role="radiogroup"
        aria-label="What would you like to do?"
        className="flex flex-wrap gap-2 sm:col-span-2"
      >
        {[
          [false, "Send a message"],
          [true, isCar ? "Book a test drive" : "Book a visit"],
        ].map(([v, label]) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={visit === v}
            onClick={() => setVisit(v as boolean)}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${
              visit === v
                ? "border-brand bg-brand text-on-brand"
                : "border-line bg-surface"
            }`}
          >
            {label as string}
          </button>
        ))}
      </div>
      <ErrorList errors={errors} />
      <label className="flex flex-col gap-1 text-sm font-medium">
        Your name
        <input required name="name" autoComplete="name" className={FIELD} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Mobile number
        <input required name="phone" {...PHONE_PROPS} className={FIELD} />
      </label>
      {visit && (
        <>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Preferred date
            <input
              required
              name="visit_date"
              type="date"
              min={today}
              className={FIELD}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Preferred time
            <input
              name="visit_time"
              type="time"
              min="08:00"
              max="20:00"
              defaultValue="11:00"
              className={FIELD}
            />
          </label>
        </>
      )}
      <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">
        Message
        <textarea
          required
          name="message"
          rows={3}
          defaultValue={`Hi, I am interested in this ${thing}. Is it still available?`}
          className={FIELD}
        />
      </label>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-on-brand disabled:opacity-60"
        >
          {busy ? "Sending…" : visit ? "Request this time" : "Send message"}
        </button>
      </div>
    </form>
  );
}
