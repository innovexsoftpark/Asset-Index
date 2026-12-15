"use client";

import { useState } from "react";
import { ErrorList, Sent } from "@/components/FormStatus";
import { FIELD, PHONE_PROPS, asErrors, sendJSON } from "@/lib/forms";
import { trackConversion } from "@/lib/track";

/** Call-back request on the advertise page. Saved as an "advertise" lead in the CRM. */
export function AdvertiseForm() {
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
        source: "advertise",
        name: f.get("name"),
        phone: f.get("phone"),
        role: f.get("role"),
        volume: f.get("volume"),
        message: f.get("message") || null,
      });
      trackConversion("advertise_lead");
      setDone(res.message ?? "Thanks. Our team will call you.");
    } catch (err) {
      setErrors(asErrors(err));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <Sent>{done} We usually call within one working day.</Sent>;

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
      <label className="flex flex-col gap-1 text-sm font-medium">
        I am
        <select name="role" className={FIELD} defaultValue="owner">
          <option value="owner">An owner selling or renting</option>
          <option value="agent">A property agent</option>
          <option value="developer">A developer with a project</option>
          <option value="dealer">A car dealer</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Number of listings
        <select name="volume" className={FIELD} defaultValue="1">
          <option value="1">Just one</option>
          <option value="2-10">2 to 10</option>
          <option value="11-50">11 to 50</option>
          <option value="50+">More than 50</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium sm:col-span-2">
        What would you like to promote? (optional)
        <textarea
          name="message"
          rows={3}
          placeholder="For example: a 3 bed flat in Mirpur, or a new project in Purbachal"
          className={FIELD}
        />
      </label>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-on-brand disabled:opacity-60"
        >
          {busy ? "Sending…" : "Request a call back"}
        </button>
      </div>
    </form>
  );
}
