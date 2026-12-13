import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FavoriteButton } from "@/components/FavoriteButton";
import { JsonLd } from "@/components/JsonLd";
import { ListingGallery } from "@/components/ListingGallery";
import { ListingContactForm } from "@/components/ListingContactForm";
import { ReportListing } from "@/components/ReportListing";
import { ShareListing } from "@/components/ShareListing";
import { formatBDT, getListing, type Listing } from "@/lib/api";
import { SITE_URL } from "@/lib/site";

/** Short reference buyers can quote on the phone, e.g. "AI-000123". */
function listingRef(id: number) {
  return `AI-${String(id).padStart(6, "0")}`;
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = await getListing((await params).slug);
  if (!listing) return { title: "Listing not found" };
  return {
    title: listing.title,
    description: listing.description.slice(0, 155),
    alternates: { canonical: `/listing/${listing.slug}` },
  };
}

export default async function ListingPage({ params }: Props) {
  const listing = await getListing((await params).slug);
  if (!listing) notFound();

  const facts: [string, string][] = [];
  if (listing.property) {
    const p = listing.property;
    facts.push(["Type", p.type]);
    if (p.size) facts.push(["Size", `${p.size} ${p.size_unit ?? ""}`]);
    if (p.bedrooms) facts.push(["Bedrooms", String(p.bedrooms)]);
    if (p.bathrooms) facts.push(["Bathrooms", String(p.bathrooms)]);
  }
  if (listing.car) {
    const c = listing.car;
    facts.push(
      ["Make", c.make],
      ["Model", c.model],
      ["Year", String(c.year)],
      ["Condition", c.condition],
    );
    if (c.mileage_km !== null)
      facts.push(["Mileage", `${c.mileage_km.toLocaleString("en-IN")} km`]);
    if (c.fuel) facts.push(["Fuel", c.fuel]);
    if (c.transmission) facts.push(["Transmission", c.transmission]);
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-8">
      <p className="text-sm text-subtle">
        {listing.location?.name}
        {listing.location && " · "}
        Ref {listingRef(listing.id)}
      </p>
      <h1 className="mt-1 text-2xl font-bold">{listing.title}</h1>
      <p className="mt-2 text-2xl font-bold text-brand">
        {formatBDT(listing.price)}
        {listing.purpose === "rent" && (
          <span className="text-base font-normal text-subtle"> /month</span>
        )}
        {listing.price_negotiable && (
          <span className="ml-2 text-sm font-normal text-subtle">
            Negotiable
          </span>
        )}
      </p>
      <div className="mt-4 flex flex-wrap items-start gap-3">
        <FavoriteButton slug={listing.slug} />
        <ShareListing
          url={`${SITE_URL}/listing/${listing.slug}`}
          title={listing.title}
        />
      </div>
      <ListingGallery photos={listing.media ?? []} title={listing.title} />
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line bg-surface p-3">
            <dt className="text-xs text-subtle">{k}</dt>
            <dd className="font-medium capitalize">{v}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-8 text-lg font-semibold">Description</h2>
      <p className="mt-2 whitespace-pre-line">{listing.description}</p>

      <section
        aria-labelledby="contact-seller"
        className="mt-10 rounded-2xl border border-line bg-surface p-6"
      >
        <h2 id="contact-seller" className="text-lg font-semibold">
          Interested? Contact the seller
        </h2>
        <p className="mt-1 mb-4 text-sm text-subtle">
          Send a message or ask for a {listing.car ? "test drive" : "visit"}. We
          pass it on and call you to confirm.
        </p>
        <ListingContactForm slug={listing.slug} isCar={!!listing.car} />
      </section>
      <ReportListing slug={listing.slug} />
      <JsonLd data={listingSchema(listing)} />
    </article>
  );
}

/** schema.org data for a listing: a car, or a property offered for sale or rent. */
function listingSchema(l: Listing) {
  const url = `${SITE_URL}/listing/${l.slug}`;
  const offers = {
    "@type": "Offer",
    price: l.price,
    priceCurrency: "BDT",
    availability: "https://schema.org/InStock",
    url,
    ...(l.purpose === "rent"
      ? {
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: l.price,
            priceCurrency: "BDT",
            unitCode: "MON",
          },
        }
      : {}),
  };
  if (l.car) {
    return {
      "@context": "https://schema.org",
      "@type": "Car",
      name: l.title,
      description: l.description,
      url,
      ...(l.media?.length ? { image: l.media.map((m) => m.url) } : {}),
      brand: { "@type": "Brand", name: l.car.make },
      model: l.car.model,
      vehicleModelDate: String(l.car.year),
      itemCondition:
        l.car.condition === "new"
          ? "https://schema.org/NewCondition"
          : "https://schema.org/UsedCondition",
      ...(l.car.mileage_km !== null
        ? {
            mileageFromOdometer: {
              "@type": "QuantitativeValue",
              value: l.car.mileage_km,
              unitCode: "KMT",
            },
          }
        : {}),
      offers,
    };
  }
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: l.title,
    description: l.description,
    url,
    ...(l.media?.length ? { image: l.media.map((m) => m.url) } : {}),
    ...(l.published_at ? { datePosted: l.published_at } : {}),
    ...(l.location
      ? { contentLocation: { "@type": "Place", name: l.location.name } }
      : {}),
    offers,
  };
}
