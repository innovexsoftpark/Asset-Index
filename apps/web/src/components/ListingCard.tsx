import Link from "next/link";
import { formatBDT, type Listing } from "@/lib/api";

const PROPERTY_LABEL: Record<string, string> = {
  land: "Land",
  flat: "Flat",
  house: "House",
  commercial: "Commercial",
};

export function ListingCard({ listing }: { listing: Listing }) {
  const facts: string[] = [];
  if (listing.property) {
    const p = listing.property;
    facts.push(PROPERTY_LABEL[p.type] ?? p.type);
    if (p.size) facts.push(`${p.size} ${p.size_unit ?? ""}`.trim());
    if (p.bedrooms) facts.push(`${p.bedrooms} bed`);
    if (p.bathrooms) facts.push(`${p.bathrooms} bath`);
  }
  if (listing.car) {
    const c = listing.car;
    facts.push(`${c.year}`, c.condition);
    if (c.mileage_km !== null)
      facts.push(`${c.mileage_km.toLocaleString("en-IN")} km`);
    if (c.transmission) facts.push(c.transmission);
  }

  return (
    <Link
      href={`/listing/${listing.slug}`}
      className="group flex flex-col rounded-xl border border-line bg-surface p-4 transition hover:border-brand hover:shadow-sm"
    >
      {listing.cover_url ? (
        // Shown whole (object-contain), never cropped.
        // eslint-disable-next-line @next/next/no-img-element -- photos come from the API's storage host
        <img
          src={listing.cover_url}
          alt=""
          loading="lazy"
          className="mb-3 aspect-[4/3] w-full rounded-lg bg-muted object-contain"
        />
      ) : (
        <div className="mb-3 flex aspect-[4/3] items-center justify-center rounded-lg bg-muted text-sm text-subtle">
          No photo yet
        </div>
      )}
      <span className="text-xs font-medium uppercase tracking-wide text-brand">
        {listing.vertical === "car"
          ? "Car for sale"
          : listing.purpose === "rent"
            ? "For rent"
            : "For sale"}
      </span>
      <h3 className="mt-1 line-clamp-2 font-semibold group-hover:text-brand">
        {listing.title}
      </h3>
      <p className="mt-1 text-lg font-bold">
        {formatBDT(listing.price)}
        {listing.purpose === "rent" && listing.vertical !== "car" && (
          <span className="text-sm font-normal text-subtle"> /month</span>
        )}
      </p>
      {listing.location && (
        <p className="mt-1 text-sm text-subtle">{listing.location.name}</p>
      )}
      <p className="mt-2 text-sm text-subtle">{facts.join(" · ")}</p>
    </Link>
  );
}
