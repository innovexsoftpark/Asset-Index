import type { Metadata } from "next";
import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { SearchBox } from "@/components/SearchBox";
import { searchListings } from "@/lib/api";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const CATEGORIES = [
  {
    label: "Flats for sale",
    href: "/search?vertical=property&purpose=sale&type=flat",
  },
  {
    label: "Flats for rent",
    href: "/search?vertical=property&purpose=rent&type=flat",
  },
  { label: "Houses", href: "/search?vertical=property&type=house" },
  {
    label: "Land and plots",
    href: "/search?vertical=property&purpose=sale&type=land",
  },
  {
    label: "Commercial space",
    href: "/search?vertical=property&type=commercial",
  },
  { label: "Cars", href: "/search?vertical=car" },
];

// Location slugs come from the API's LocationSeeder; a search on a district
// or division also includes every area inside it.
const POPULAR_LOCATIONS = [
  { name: "Gulshan", slug: "dhaka-gulshan", region: "Dhaka" },
  { name: "Banani", slug: "dhaka-banani", region: "Dhaka" },
  { name: "Dhanmondi", slug: "dhaka-dhanmondi", region: "Dhaka" },
  { name: "Uttara", slug: "dhaka-uttara", region: "Dhaka" },
  { name: "Bashundhara R/A", slug: "dhaka-bashundhara-ra", region: "Dhaka" },
  { name: "Mirpur", slug: "dhaka-mirpur", region: "Dhaka" },
  { name: "Gazipur", slug: "gazipur", region: "Dhaka division" },
  { name: "Aftab Nagar", slug: "dhaka-aftab-nagar", region: "Dhaka" },
  { name: "Jalshiri Abashon", slug: "dhaka-jalshiri-abashon", region: "Dhaka" },
  {
    name: "Sunvalley Abashon",
    slug: "dhaka-sunvalley-abashon",
    region: "Dhaka",
  },
  {
    name: "Purbachal Residential Model Town",
    slug: "narayanganj-purbachal",
    region: "Narayanganj",
  },
  { name: "Green Model Town", slug: "dhaka-green-model-town", region: "Dhaka" },
  {
    name: "Bashundhara Riverview",
    slug: "dhaka-bashundhara-riverview",
    region: "Dhaka",
  },
];

// Each point describes something the site does today.
const REASONS = [
  {
    title: "Free to search and post",
    body: "Browse every ad and post your own without paying.",
  },
  {
    title: "Every ad reviewed",
    body: "Our team checks each ad before it goes live.",
  },
  {
    title: "Talk to sellers directly",
    body: "Send a message, ask for a visit or chat with us on WhatsApp.",
  },
  {
    title: "Tools to decide",
    body: "Check typical prices per square foot and work out a home loan instalment.",
  },
];

export default async function Home() {
  const latest = await searchListings({});
  const listings = latest?.data.slice(0, 8) ?? [];

  return (
    <>
      {/* First screen: the 41-second promo reel, one inch (96px) taller than the
          space under the header (owner request 2026-12-07). Phones in
          portrait get the vertical cut. Header is 113px (145px on lg), so
          100svh - header + 96px = 100svh-17px (100svh-49px on lg). */}
      <section className="relative h-[calc(100svh-17px)] w-full lg:h-[calc(100svh-49px)] overflow-hidden bg-black">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          poster="/videos/promo-poster.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="Short video about Asset Index: buy, sell or rent flats, houses, land and commercial space, buy and sell cars, and post your own ad."
        >
          <source
            src="/videos/asset-index-promo-vertical.mp4"
            type="video/mp4"
            media="(orientation: portrait)"
          />
          <source src="/videos/asset-index-promo-web.mp4" type="video/mp4" />
        </video>
        <a
          href="#search"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-5 py-2.5 text-sm font-semibold text-[#0f1a12] shadow-lg hover:bg-white"
        >
          Start searching ↓
        </a>
      </section>

      <section id="search" className="bg-brand/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-16 text-center">
          <h1 className="max-w-2xl text-3xl font-bold sm:text-4xl">
            Find your next home, plot or car in Bangladesh
          </h1>
          <p className="max-w-xl text-subtle">
            Land, flats, houses, commercial space and cars, from owners, agents
            and developers.
          </p>
          <SearchBox />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="mb-4 text-xl font-semibold">Browse by category</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="rounded-xl border border-line bg-surface p-4 text-sm font-medium hover:border-brand"
            >
              {c.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10">
        <h2 className="mb-4 text-xl font-semibold">
          Popular locations in Bangladesh
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {POPULAR_LOCATIONS.map((l) => (
            <li key={l.slug}>
              <Link
                href={`/search?vertical=property&location=${l.slug}`}
                className="block rounded-xl border border-line bg-surface p-4 hover:border-brand"
              >
                <span className="block font-medium">{l.name}</span>
                <span className="block text-xs text-subtle">{l.region}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-semibold">Recently added</h2>
          <Link href="/search" className="text-sm font-medium text-brand">
            See all ads
          </Link>
        </div>
        {listings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-8 text-center text-subtle">
            No listings yet. Listings appear here once they are published.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        )}
      </section>

      <section className="bg-brand/10">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-xl font-semibold">Why choose Asset Index</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {REASONS.map((r) => (
              <li
                key={r.title}
                className="rounded-xl border border-line bg-surface p-5"
              >
                <h3 className="font-semibold">{r.title}</h3>
                <p className="mt-1 text-sm text-subtle">{r.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
