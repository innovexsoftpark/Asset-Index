import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CarSearch } from "@/components/CarSearch";
import { JsonLd } from "@/components/JsonLd";
import { ListingCard } from "@/components/ListingCard";
import { searchListings } from "@/lib/api";

export const metadata: Metadata = {
  title: "Buy and sell cars in Bangladesh",
  description:
    "Find new, reconditioned and used cars for sale across Bangladesh on Asset Index. Search by brand, model, budget and area, and talk to the seller directly.",
  alternates: { canonical: "/cars" },
};

const carSearch = (extra: Record<string, string>) =>
  `/search?${new URLSearchParams({ vertical: "car", ...extra }).toString()}`;

const QUICK = [
  { label: "Toyota Allion", href: carSearch({ q: "Allion" }) },
  { label: "Toyota Axio", href: carSearch({ q: "Axio" }) },
  { label: "Toyota Premio", href: carSearch({ q: "Premio" }) },
  { label: "Toyota Aqua", href: carSearch({ q: "Aqua" }) },
  { label: "Honda Vezel", href: carSearch({ q: "Vezel" }) },
  { label: "Under ৳20 Lakh", href: carSearch({ max_price: "2000000" }) },
];

const POINTS = [
  {
    title: "Talk to the seller",
    text: "Send a message straight to the person selling the car. No middleman stands between you.",
  },
  {
    title: "No fee to list",
    text: "Posting a car on Asset Index costs nothing.",
  },
  {
    title: "Sale only",
    text: "Every car here is for sale. We do not list cars for rent.",
  },
  {
    title: "Search your way",
    text: "Filter by brand, model, budget and area to find the right car faster.",
  },
];

const BRANDS = [
  "Toyota",
  "Honda",
  "Nissan",
  "Mitsubishi",
  "Suzuki",
  "Hyundai",
  "Kia",
  "MG",
  "BMW",
  "Mercedes-Benz",
];

const BUDGETS: { label: string; params: Record<string, string> }[] = [
  { label: "Under ৳10 Lakh", params: { max_price: "1000000" } },
  { label: "৳10 – 20 Lakh", params: { min_price: "1000000", max_price: "2000000" } },
  { label: "৳20 – 40 Lakh", params: { min_price: "2000000", max_price: "4000000" } },
  { label: "Over ৳40 Lakh", params: { min_price: "4000000" } },
];

const BUY_STEPS = [
  {
    title: "Search and filter",
    text: "Type a brand or model, pick your area, and narrow the list by budget.",
  },
  {
    title: "Compare the details",
    text: "Look at model year, registration year, engine size (CC), mileage, fuel type and the photos side by side.",
  },
  {
    title: "Meet, inspect, then pay",
    text: "Contact the seller, see the car in person, take a test drive, and check the registration papers, tax token and fitness certificate before you pay.",
  },
];

const SELL_STEPS = [
  {
    title: "Create an account",
    text: "Register with your name and email address.",
  },
  {
    title: "Post your car",
    text: "Add the make, model, year, mileage, price and clear photos.",
  },
  {
    title: "Hear from buyers",
    text: "Buyers contact you directly. You agree the price and hand-over with them.",
  },
];

const FAQ = [
  {
    q: "How do I post my car?",
    a: "Create a free account, open “Post your property or car”, choose Car, and fill in the details and price. Your ad goes live after a quick check.",
  },
  {
    q: "Does it cost anything to list a car?",
    a: "No. Listing a car on Asset Index is free.",
  },
  {
    q: "What is the difference between used and reconditioned?",
    a: "A used car has already been registered and driven in Bangladesh. A reconditioned car was used abroad (often in Japan), then imported and prepared for sale, and is usually registered here for the first time by its new owner.",
  },
  {
    q: "How do I contact a seller?",
    a: "Open the car's page and use the message form there. The seller gets your message and replies to you directly.",
  },
  {
    q: "Can I rent a car here?",
    a: "No. Asset Index lists cars for sale only. Rentals are available for property, not cars.",
  },
  {
    q: "Which areas are covered?",
    a: "Sellers anywhere in Bangladesh can post a car. Use the location filter to see cars near you.",
  },
];

export default async function CarsPage() {
  const latest = await searchListings({ vertical: "car" });
  const cars = (latest?.data ?? []).slice(0, 6);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />

      {/* Owner's banner (2096x512), shown whole - never cropped. It sits at the
          bottom, full width; the space above it is filled with the banner's own top row (hero-top.png, stretched), so there is no seam.
          Phones: text first, banner below. md+: text over the empty left side. */}
      <section className="relative overflow-hidden bg-[#0a5842] bg-[url(/cars/hero-top.png)] bg-[length:100%_100%] bg-no-repeat pb-[24.43vw] text-white md:min-h-[24.43vw] md:pb-0">
        <Image
          src="/cars/hero.jpg"
          alt=""
          width={2096}
          height={512}
          priority
          quality={90}
          sizes="100vw"
          className="pointer-events-none absolute bottom-0 left-0 h-auto w-full select-none"
        />
        <div className="relative mx-auto max-w-6xl px-4 pt-10 pb-6 md:py-12 lg:py-14 [&>*]:md:max-w-[50%] [&>*]:lg:max-w-[52%]">
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-balance md:text-4xl">
            Buy and sell cars in Bangladesh
          </h1>
          <p className="mt-3 max-w-2xl text-base opacity-90">
            New, reconditioned and used cars for sale from sellers across the
            country. Find one that fits your budget, or post your own car.
          </p>
          <div className="mt-6">
            <CarSearch />
          </div>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Popular searches">
            {QUICK.map((c) => (
              <li key={c.label}>
                <Link
                  href={c.href}
                  className="inline-flex h-8 items-center rounded-full border border-white/50 bg-black/10 px-3 text-sm hover:bg-white hover:text-brand"
                >
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {POINTS.map((p) => (
            <li key={p.title} className="rounded-xl border border-line p-5">
              <h2 className="font-semibold">{p.title}</h2>
              <p className="mt-1 text-sm text-subtle">{p.text}</p>
            </li>
          ))}
        </ul>

        <section aria-labelledby="brands-title" className="mt-14">
          <h2 id="brands-title" className="text-2xl font-semibold tracking-tight">
            Popular brands
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {BRANDS.map((b) => (
              <li key={b}>
                <Link
                  href={carSearch({ q: b })}
                  className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand"
                >
                  <span
                    aria-hidden
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 font-bold text-brand"
                  >
                    {b[0]}
                  </span>
                  <span className="min-w-0 truncate text-sm font-medium">{b}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="budget-title" className="mt-14">
          <h2 id="budget-title" className="text-2xl font-semibold tracking-tight">
            Shop by budget
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {BUDGETS.map((b) => (
              <li key={b.label}>
                <Link
                  href={carSearch(b.params)}
                  className="flex h-16 items-center justify-center rounded-xl bg-muted px-3 text-center text-sm font-semibold hover:bg-brand hover:text-on-brand"
                >
                  {b.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="latest-title" className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="latest-title" className="text-2xl font-semibold tracking-tight">
              Latest cars
            </h2>
            <Link
              href={carSearch({})}
              className="text-sm font-semibold text-brand hover:underline"
            >
              See all cars
            </Link>
          </div>
          {cars.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-line p-8 text-center text-subtle">
              No cars listed yet.
            </p>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cars.map((l) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </div>
          )}
        </section>

        <section className="mt-14 max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight">
            A simple place to buy and sell a car
          </h2>
          <p className="mt-3 text-subtle">
            Asset Index brings car buyers and sellers in Bangladesh together in
            one place. Sellers post their own cars with photos, price and key
            details. Buyers search, compare and speak to the seller before
            making a decision. We keep the listings tidy and the steps clear, so
            you can focus on finding the right car.
          </p>
        </section>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {[
            { id: "buy-steps", title: "How buying works", steps: BUY_STEPS },
            { id: "sell-steps", title: "How selling works", steps: SELL_STEPS },
          ].map((block) => (
            <section
              key={block.id}
              aria-labelledby={block.id}
              className="min-w-0 rounded-2xl bg-brand/5 p-6"
            >
              <h2 id={block.id} className="text-xl font-semibold">
                {block.title}
              </h2>
              <ol className="mt-4 grid gap-4">
                {block.steps.map((s, n) => (
                  <li key={s.title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-on-brand">
                      {n + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-semibold">{s.title}</h3>
                      <p className="mt-0.5 text-sm text-subtle">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <section className="mt-14 rounded-2xl bg-brand/10 p-6 md:p-8">
          <h2 className="text-xl font-semibold">Selling your car?</h2>
          <p className="mt-2 max-w-2xl text-sm text-subtle">
            Put it in front of buyers across Bangladesh. Listing is free, and
            buyers contact you directly.
          </p>
          <Link
            href="/post-property"
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90"
          >
            Post your car
          </Link>
        </section>

        <section aria-labelledby="faq-title" className="mt-14 max-w-3xl">
          <h2 id="faq-title" className="text-2xl font-semibold tracking-tight">
            Common questions
          </h2>
          <dl className="mt-5 grid gap-5">
            {FAQ.map((f) => (
              <div key={f.q}>
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-1 text-sm text-subtle">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
