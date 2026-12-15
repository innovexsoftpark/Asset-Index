"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorList, Sent } from "@/components/FormStatus";
import { PhotoManager } from "@/components/PhotoManager";
import type { Listing } from "@/lib/api";
import { asErrors, FIELD, getJSON, sendJSON } from "@/lib/forms";
import { useSession } from "@/lib/useSession";

/**
 * The owner edits an ad: its main details and its photos. Saving the details
 * sends the ad back to review; photo changes are saved at once.
 */
export function EditListing({ slug }: { slug: string }) {
  const session = useSession();
  const token = session?.token;
  const [listing, setListing] = useState<Listing | null>(null);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    getJSON<{ data: Listing }>(`/me/listings/${slug}`, token).then(
      (r) => setListing(r.data),
      () => setLoadError("We could not find this ad in your account."),
    );
  }, [slug, token]);

  if (!session)
    return (
      <Shell>
        <p className="text-subtle">
          Please <Link href="/login" className="font-semibold text-brand">sign in</Link> to edit your ad.
        </p>
      </Shell>
    );
  if (loadError) return <Shell><p className="text-red-700">{loadError}</p></Shell>;
  if (!listing) return <Shell><p className="text-subtle">Loading…</p></Shell>;

  const l = listing;
  const isCar = l.vertical === "car";

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const num = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
    setBusy(true);
    setErrors([]);
    setSent("");
    try {
      const r = await sendJSON<{ data: Listing }>(
        `/listings/${slug}`,
        {
          purpose: isCar ? "sale" : f.get("purpose"),
          title: f.get("title"),
          description: f.get("description"),
          price: num("price"),
          price_negotiable: f.get("negotiable") === "on",
          location_id: l.location?.id,
          address: f.get("address") || null,
          ...(isCar
            ? {
                car: {
                  car_make_id: l.car?.car_make_id,
                  car_model_id: l.car?.car_model_id ?? null,
                  year: l.car?.year,
                  condition: l.car?.condition,
                  mileage_km: num("mileage_km"),
                },
              }
            : {
                property: {
                  type: l.property?.type,
                  size: num("size"),
                  size_unit: f.get("size") ? l.property?.size_unit ?? "sqft" : null,
                  bedrooms: num("bedrooms"),
                  bathrooms: num("bathrooms"),
                },
              }),
        },
        { method: "PUT", token },
      );
      setListing(r.data);
      setSent("Saved. Your ad goes back to our team for a quick check before it is live again.");
    } catch (err) {
      setErrors(asErrors(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      <p className="text-sm">
        <Link href="/account" className="text-brand underline">
          ← My account
        </Link>
      </p>
      <h1 className="mt-2 text-2xl font-bold">Edit your ad</h1>
      {l.status === "rejected" && l.rejection_reason && (
        <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm">
          Not approved: {l.rejection_reason}
        </p>
      )}

      <section className="mt-6 rounded-2xl border border-line bg-surface p-5">
        <h2 className="mb-3 text-lg font-semibold">Photos</h2>
        <PhotoManager slug={slug} token={session.token} />
      </section>

      <form onSubmit={save} className="mt-6 grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">Details</h2>
        <ErrorList errors={errors} />
        {sent && <div className="sm:col-span-2"><Sent>{sent}</Sent></div>}
        <label className="block text-sm font-medium sm:col-span-2">
          Title
          <input name="title" defaultValue={l.title} required minLength={10} maxLength={150} className={`${FIELD} mt-1`} />
        </label>
        {!isCar && (
          <label className="block text-sm font-medium">
            For
            <select name="purpose" defaultValue={l.purpose} className={`${FIELD} mt-1`}>
              <option value="sale">Sale</option>
              <option value="rent">Rent</option>
            </select>
          </label>
        )}
        <label className="block text-sm font-medium">
          Price (Tk{!isCar && l.purpose === "rent" ? " per month" : ""})
          <input name="price" type="number" min={1} defaultValue={l.price} required className={`${FIELD} mt-1`} />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input name="negotiable" type="checkbox" defaultChecked={l.price_negotiable} />
          Price is negotiable
        </label>
        {isCar ? (
          <label className="block text-sm font-medium">
            Mileage in km (optional)
            <input name="mileage_km" type="number" min={0} defaultValue={l.car?.mileage_km ?? ""} className={`${FIELD} mt-1`} />
          </label>
        ) : (
          <>
            <label className="block text-sm font-medium">
              Size in {l.property?.size_unit ?? "sqft"} (optional)
              <input name="size" type="number" min={0} step="any" defaultValue={l.property?.size ?? ""} className={`${FIELD} mt-1`} />
            </label>
            {l.property?.type !== "land" && (
              <>
                <label className="block text-sm font-medium">
                  Bedrooms (optional)
                  <input name="bedrooms" type="number" min={0} max={20} defaultValue={l.property?.bedrooms ?? ""} className={`${FIELD} mt-1`} />
                </label>
                <label className="block text-sm font-medium">
                  Bathrooms (optional)
                  <input name="bathrooms" type="number" min={0} max={20} defaultValue={l.property?.bathrooms ?? ""} className={`${FIELD} mt-1`} />
                </label>
              </>
            )}
          </>
        )}
        <label className="block text-sm font-medium sm:col-span-2">
          Address (optional)
          <input name="address" defaultValue={l.address ?? ""} maxLength={255} className={`${FIELD} mt-1`} />
        </label>
        <label className="block text-sm font-medium sm:col-span-2">
          Description
          <textarea name="description" defaultValue={l.description} required minLength={30} maxLength={5000} rows={6} className={`${FIELD} mt-1`} />
        </label>
        <p className="text-sm text-subtle sm:col-span-2">
          To change the area or the kind of ad, delete this one and post a new ad.
        </p>
        <button type="submit" disabled={busy} className="justify-self-start rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand">
          {busy ? "Saving…" : "Save and send for review"}
        </button>
      </form>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-4xl px-4 py-8">{children}</div>;
}
