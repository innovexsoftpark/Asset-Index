"use client";

import { useState } from "react";
import type { Location } from "@/lib/api";
import { trackConversion } from "@/lib/track";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
const FIELD =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm";

type Errors = Record<string, string[]>;

/** Free consultation request, saved through POST /home-loan-requests. */
export function HomeLoanForm({ areas }: { areas: [string, Location[]][] }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const num = (k: string) => {
      const v = String(f.get(k) ?? "").trim();
      return v ? Number(v) : null;
    };
    setBusy(true);
    setErrors({});
    try {
      const res = await fetch(`${API}/home-loan-requests`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: f.get("name"),
          phone: f.get("phone"),
          email: f.get("email") || null,
          location_id: num("location_id"),
          property_type: f.get("property_type") || null,
          existing_emi: num("existing_emi"),
          employment: f.get("employment"),
          monthly_income: num("monthly_income"),
          property_price: num("property_price"),
          loan_amount: num("loan_amount"),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw json;
      trackConversion("home_loan_request");
      setDone(json.message ?? "Thanks. Our home loan team will call you.");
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

  if (done) {
    return (
      <p
        role="status"
        className="rounded-xl border border-brand bg-brand/10 p-6 text-sm"
      >
        {done} We usually call within one working day.
      </p>
    );
  }

  const errorList = Object.values(errors).flat();

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {errorList.length > 0 && (
        <ul
          role="alert"
          className="list-disc rounded-lg border border-red-500/40 bg-red-500/10 p-3 pl-8 text-sm sm:col-span-2"
        >
          {errorList.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      <label className="flex flex-col gap-1 text-sm font-medium">
        Your name
        <input
          required
          name="name"
          autoComplete="name"
          maxLength={120}
          className={FIELD}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Mobile number
        <input
          required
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
        Email (optional)
        <input
          name="email"
          type="email"
          autoComplete="email"
          className={FIELD}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Where are you buying?
        <select name="location_id" className={FIELD} defaultValue="">
          <option value="">Not decided yet</option>
          {areas.map(([district, list]) => (
            <optgroup key={district} label={district}>
              {list.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        What are you buying?
        <select name="property_type" className={FIELD} defaultValue="">
          <option value="">Not decided yet</option>
          <option value="flat">A flat</option>
          <option value="house">A house</option>
          <option value="plot">A plot of land</option>
          <option value="construction">Building on my own land</option>
          <option value="commercial">Commercial space</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Work
        <select name="employment" className={FIELD} defaultValue="salaried">
          <option value="salaried">Salaried job</option>
          <option value="business">Own business</option>
          <option value="professional">
            Doctor, engineer or other professional
          </option>
          <option value="abroad">Working abroad (NRB)</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Monthly income (৳, optional)
        <input name="monthly_income" type="number" min={0} className={FIELD} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Loan instalments you pay now (৳ a month, optional)
        <input name="existing_emi" type="number" min={0} className={FIELD} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Property price (৳, optional)
        <input name="property_price" type="number" min={0} className={FIELD} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Loan you need (৳, optional)
        <input name="loan_amount" type="number" min={0} className={FIELD} />
      </label>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <label className="flex items-start gap-2 text-sm">
          <input required type="checkbox" className="mt-1" />
          <span>
            I agree that Asset Index may call me about a home loan and share my
            details with a partner bank only after I say yes.
          </span>
        </label>
        <div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-on-brand disabled:opacity-60"
          >
            {busy ? "Sending…" : "Get a free consultation"}
          </button>
        </div>
      </div>
    </form>
  );
}
