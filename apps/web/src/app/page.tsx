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

export default async function Home() {
  const latest = await searchListings({});
  const listings = latest?.data.slice(0, 8) ?? [];

  return (
    <>
      {/* First screen: the 25-second promo reel fills the viewport. Phones in
          portrait get the vertical cut so the text in the video is not cropped. */}
      <section className="relative h-[calc(100svh-113px)] w-full lg:h-[calc(100svh-145px)] overflow-hidden bg-black">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          poster="/videos/promo-poster.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="Short video about Asset Index: buy, sell or rent flats, houses, land and commercial space, buy and sell cars, and post a free ad."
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
            Land, flats, houses, commercial space and cars, from owners and
            verified agents.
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

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="mb-4 text-xl font-semibold">Latest listings</h2>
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
    </>
  );
}
