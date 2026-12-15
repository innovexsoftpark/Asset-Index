"use client";

import Link from "next/link";
import { useState } from "react";
import { PhotoManager } from "@/components/PhotoManager";
import type { CarMake, Location } from "@/lib/api";
import { saveSession } from "@/lib/session";

// Three-step posting form. It signs the person in (or creates an account),
// then sends the listing to POST /listings. New listings start as "pending"
// and go live after the team checks them.

type Areas = [string, Location[]][];

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

const FIELD =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm";
// Block label: the "(optional)" note stays on the same line as the label text.
const LABEL =
  "block text-sm font-medium [&>input]:mt-1 [&>select]:mt-1 [&>textarea]:mt-1 [&>input]:block [&>select]:block [&>textarea]:block";

const PROPERTY_TYPES = [
  { value: "flat", label: "Flat / apartment" },
  { value: "house", label: "House" },
  { value: "land", label: "Land / plot" },
  { value: "commercial", label: "Commercial space" },
];
const UNITS = ["sqft", "katha", "decimal", "bigha"];
const FUELS = ["petrol", "octane", "diesel", "cng", "hybrid", "electric"];
const CONDITIONS = [
  { value: "used", label: "Used" },
  { value: "reconditioned", label: "Reconditioned" },
  { value: "new", label: "Brand new" },
];
const STEPS = ["What and where", "Details and price", "Your account"];

type Errors = Record<string, string[]>;

export function PostListingForm({
  areas,
  makes,
}: {
  areas: Areas;
  makes: CarMake[];
}) {
  const [step, setStep] = useState(0);
  const [v, setV] = useState<Record<string, string>>({
    vertical: "property",
    purpose: "sale",
    type: "flat",
    size_unit: "sqft",
    condition: "used",
    account: "new",
  });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState<{ slug: string; token: string } | null>(
    null,
  );

  const set = (k: string) => (e: { target: { value: string } }) =>
    setV((o) => ({ ...o, [k]: e.target.value }));
  const isCar = v.vertical === "car";
  const isLand = !isCar && v.type === "land";
  const models =
    makes.find((m) => String(m.id) === v.car_make_id)?.models ?? [];

  if (done) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-brand bg-brand/10 p-6"
      >
        <h2 className="text-xl font-semibold">Thanks, your ad is in.</h2>
        <p className="mt-2 text-sm">
          Our team checks every ad before it goes live, usually within one
          working day. Add photos now, or later from My account.
        </p>
        <h3 className="mt-6 mb-3 font-semibold">Photos</h3>
        <PhotoManager slug={done.slug} token={done.token} />
        <Link
          href="/account"
          className="mt-6 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand"
        >
          Go to My account
        </Link>
      </div>
    );
  }

  function next(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      void submit();
    }
  }

  async function call(path: string, body: unknown, token?: string) {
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

  async function submit() {
    setBusy(true);
    setErrors({});
    try {
      const auth =
        v.account === "new"
          ? await call("/auth/register", {
              name: v.name,
              email: v.email,
              phone: v.phone || null,
              password: v.password,
              password_confirmation: v.password,
              role: "seller",
            })
          : await call("/auth/login", { email: v.email, password: v.password });

      const num = (k: string) => (v[k] ? Number(v[k]) : null);
      const listing = await call(
        "/listings",
        {
          vertical: v.vertical,
          purpose: isCar ? "sale" : v.purpose,
          title: v.title,
          description: v.description,
          price: num("price"),
          price_negotiable: v.negotiable === "1",
          location_id: num("location_id"),
          address: v.address || null,
          ...(isCar
            ? {
                car: {
                  car_make_id: num("car_make_id"),
                  car_model_id: num("car_model_id"),
                  year: num("year"),
                  mileage_km: num("mileage_km"),
                  fuel: v.fuel || null,
                  transmission: v.transmission || null,
                  condition: v.condition,
                },
              }
            : {
                property: {
                  type: v.type,
                  size: num("size"),
                  size_unit: v.size ? v.size_unit : null,
                  bedrooms: isLand ? null : num("bedrooms"),
                  bathrooms: isLand ? null : num("bathrooms"),
                },
              }),
        },
        auth.token,
      );
      // Keep them signed in, so they can add photos and manage the ad.
      saveSession(auth.token, auth.user?.data ?? auth.user);
      setDone({ slug: listing.data.slug, token: auth.token });
    } catch (err) {
      const e = err as { errors?: Errors; message?: string };
      setErrors(
        e.errors ?? {
          form: [
            e.message ?? "We could not reach the server. Please try again.",
          ],
        },
      );
    } finally {
      setBusy(false);
    }
  }

  const errorList = Object.values(errors).flat();

  return (
    <form
      onSubmit={next}
      className="grid gap-6 rounded-2xl bg-surface p-5 shadow-lg sm:p-8"
    >
      <ol
        className="grid grid-cols-3 gap-2 text-xs sm:text-sm"
        aria-label="Steps"
      >
        {STEPS.map((s, i) => (
          <li
            key={s}
            aria-current={i === step ? "step" : undefined}
            className={`border-t-4 pt-2 ${i <= step ? "border-brand font-semibold" : "border-line text-subtle"}`}
          >
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      {errorList.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-red-600 bg-red-600/10 p-4 text-sm"
        >
          <p className="font-semibold">Please check these and try again:</p>
          <ul className="mt-1 list-disc pl-5">
            {errorList.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {step === 0 && (
        <div className="grid gap-4">
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="mb-1 text-sm font-medium">
              What are you posting?
            </legend>
            {[
              { value: "property", label: "Property" },
              { value: "car", label: "Car" },
            ].map((o) => (
              <Choice
                key={o.value}
                name="vertical"
                value={o.value}
                label={o.label}
                v={v}
                set={set}
              />
            ))}
          </fieldset>

          {isCar && (
            <p className="text-sm text-subtle">
              Cars are listed for sale only.
            </p>
          )}
          {!isCar && (
            <>
              <fieldset className="grid grid-cols-2 gap-2">
                <legend className="mb-1 text-sm font-medium">I want to</legend>
                <Choice
                  name="purpose"
                  value="sale"
                  label="Sell"
                  v={v}
                  set={set}
                />
                <Choice
                  name="purpose"
                  value="rent"
                  label="Rent out"
                  v={v}
                  set={set}
                />
              </fieldset>
              <label className={LABEL}>
                Property type
                <select value={v.type} onChange={set("type")} className={FIELD}>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          <label className={LABEL}>
            Area
            <select
              required
              value={v.location_id ?? ""}
              onChange={set("location_id")}
              className={FIELD}
            >
              <option value="" disabled>
                Choose an area
              </option>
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
          <label className={LABEL}>
            Road, block or landmark{" "}
            <span className="font-normal text-subtle">(optional)</span>
            <input
              value={v.address ?? ""}
              onChange={set("address")}
              maxLength={255}
              className={FIELD}
              placeholder="e.g. Road 7, Block C"
            />
          </label>
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-4">
          {isCar ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={LABEL}>
                  Make
                  <select
                    required
                    value={v.car_make_id ?? ""}
                    onChange={(e) =>
                      setV((o) => ({
                        ...o,
                        car_make_id: e.target.value,
                        car_model_id: "",
                      }))
                    }
                    className={FIELD}
                  >
                    <option value="" disabled>
                      Choose a make
                    </option>
                    {makes.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={LABEL}>
                  Model{" "}
                  <span className="font-normal text-subtle">(optional)</span>
                  <select
                    value={v.car_model_id ?? ""}
                    onChange={set("car_model_id")}
                    className={FIELD}
                    disabled={!models.length}
                  >
                    <option value="">Not listed</option>
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={LABEL}>
                  Model year
                  <input
                    required
                    type="number"
                    min={1970}
                    max={new Date().getFullYear() + 1}
                    value={v.year ?? ""}
                    onChange={set("year")}
                    className={FIELD}
                    placeholder="e.g. 2018"
                  />
                </label>
                <label className={LABEL}>
                  Condition
                  <select
                    value={v.condition}
                    onChange={set("condition")}
                    className={FIELD}
                  >
                    {CONDITIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={LABEL}>
                  Kilometres run{" "}
                  <span className="font-normal text-subtle">(optional)</span>
                  <input
                    type="number"
                    min={0}
                    value={v.mileage_km ?? ""}
                    onChange={set("mileage_km")}
                    className={FIELD}
                  />
                </label>
                <label className={LABEL}>
                  Fuel{" "}
                  <span className="font-normal text-subtle">(optional)</span>
                  <select
                    value={v.fuel ?? ""}
                    onChange={set("fuel")}
                    className={FIELD}
                  >
                    <option value="">Not stated</option>
                    {FUELS.map((f) => (
                      <option key={f} value={f}>
                        {f === "cng" ? "CNG" : f[0].toUpperCase() + f.slice(1)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={LABEL}>
                  Gearbox{" "}
                  <span className="font-normal text-subtle">(optional)</span>
                  <select
                    value={v.transmission ?? ""}
                    onChange={set("transmission")}
                    className={FIELD}
                  >
                    <option value="">Not stated</option>
                    <option value="automatic">Automatic</option>
                    <option value="manual">Manual</option>
                  </select>
                </label>
              </div>
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2 sm:col-span-2">
                <label className={LABEL}>
                  Size{" "}
                  {isLand ? (
                    ""
                  ) : (
                    <span className="font-normal text-subtle">(optional)</span>
                  )}
                  <input
                    required={isLand}
                    type="number"
                    min="0.01"
                    step="any"
                    inputMode="decimal"
                    value={v.size ?? ""}
                    onChange={set("size")}
                    className={FIELD}
                    placeholder={isLand ? "e.g. 5" : "e.g. 1200"}
                  />
                </label>
                <label className={LABEL}>
                  Unit
                  <select
                    value={v.size_unit}
                    onChange={set("size_unit")}
                    className={FIELD}
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {!isLand && (
                <>
                  <label className={LABEL}>
                    Bedrooms
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={v.bedrooms ?? ""}
                      onChange={set("bedrooms")}
                      className={FIELD}
                    />
                  </label>
                  <label className={LABEL}>
                    Bathrooms
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={v.bathrooms ?? ""}
                      onChange={set("bathrooms")}
                      className={FIELD}
                    />
                  </label>
                </>
              )}
            </div>
          )}

          <label className={LABEL}>
            {v.purpose === "rent" && !isCar ? "Monthly rent (৳)" : "Price (৳)"}
            <input
              required
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={v.price ?? ""}
              onChange={set("price")}
              className={FIELD}
              placeholder="Full amount in taka, e.g. 8500000"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={v.negotiable === "1"}
              onChange={(e) =>
                setV((o) => ({ ...o, negotiable: e.target.checked ? "1" : "" }))
              }
            />
            Price is negotiable
          </label>
          <label className={LABEL}>
            Ad title
            <input
              required
              minLength={10}
              maxLength={150}
              value={v.title ?? ""}
              onChange={set("title")}
              className={FIELD}
              placeholder={
                isCar
                  ? "e.g. Toyota Axio 2017, single owner"
                  : "e.g. South-facing 3 bed flat near the main road"
              }
            />
          </label>
          <label className={LABEL}>
            Description
            <textarea
              required
              minLength={30}
              maxLength={5000}
              rows={6}
              value={v.description ?? ""}
              onChange={set("description")}
              className={FIELD}
              placeholder="What a buyer should know: condition, facilities, nearby schools or markets, papers ready…"
            />
          </label>
          <p className="rounded-lg bg-brand/10 p-3 text-sm">
            Photo upload is coming soon. For now, mention in the description
            that photos are available on request.
          </p>
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-4">
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="mb-1 text-sm font-medium">
              Do you have an account?
            </legend>
            <Choice
              name="account"
              value="new"
              label="No, create one"
              v={v}
              set={set}
            />
            <Choice
              name="account"
              value="existing"
              label="Yes, sign in"
              v={v}
              set={set}
            />
          </fieldset>
          {v.account === "new" && (
            <>
              <label className={LABEL}>
                Your name
                <input
                  required
                  autoComplete="name"
                  value={v.name ?? ""}
                  onChange={set("name")}
                  className={FIELD}
                />
              </label>
              <label className={LABEL}>
                Mobile number{" "}
                <span className="font-normal text-subtle">
                  (buyers will call this)
                </span>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  pattern="(\+?880|0)1[3-9][0-9]{8}"
                  title="A Bangladeshi mobile number, e.g. 01712345678"
                  placeholder="01XXXXXXXXX"
                  value={v.phone ?? ""}
                  onChange={set("phone")}
                  className={FIELD}
                />
              </label>
            </>
          )}
          <label className={LABEL}>
            Email
            <input
              required
              type="email"
              autoComplete="email"
              value={v.email ?? ""}
              onChange={set("email")}
              className={FIELD}
            />
          </label>
          <label className={LABEL}>
            Password{" "}
            {v.account === "new" && (
              <span className="font-normal text-subtle">
                (at least 8 characters)
              </span>
            )}
            <input
              required
              type="password"
              minLength={v.account === "new" ? 8 : undefined}
              autoComplete={
                v.account === "new" ? "new-password" : "current-password"
              }
              value={v.password ?? ""}
              onChange={set("password")}
              className={FIELD}
            />
          </label>
          <p className="text-sm text-subtle">
            Posting is free. Your ad is checked by our team before it goes live.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="rounded-lg border border-line px-5 py-3 text-sm font-semibold"
          >
            Back
          </button>
        ) : (
          <span />
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-on-brand disabled:opacity-60"
        >
          {step < STEPS.length - 1
            ? "Continue"
            : busy
              ? "Sending…"
              : "Post my ad"}
        </button>
      </div>
    </form>
  );
}

function Choice({
  name,
  value,
  label,
  v,
  set,
}: {
  name: string;
  value: string;
  label: string;
  v: Record<string, string>;
  set: (k: string) => (e: { target: { value: string } }) => void;
}) {
  return (
    <label className="flex items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10">
      <input
        type="radio"
        name={name}
        value={value}
        checked={v[name] === value}
        onChange={set(name)}
      />
      {label}
    </label>
  );
}
