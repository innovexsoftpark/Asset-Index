import type { Metadata } from "next";
import Link from "next/link";
import { AdvertiseForm } from "@/components/AdvertiseForm";

export const metadata: Metadata = {
  alternates: { canonical: "/advertise" },
  title: "Advertise with us",
  description:
    "List land, flats, houses, commercial space and cars for free, and get more buyers and tenants with featured promotion.",
};

const AUDIENCES = [
  {
    title: "Owners",
    body: "Selling a plot or renting out a flat yourself? Post it free and talk to buyers directly.",
  },
  {
    title: "Agents",
    body: "Keep all your listings in one place and get inquiries from people already searching your areas.",
  },
  {
    title: "Developers",
    body: "Show a whole project, from handover dates to unit sizes, to buyers comparing new builds.",
  },
  {
    title: "Car dealers",
    body: "Put your stock in front of people shopping for a car, next to the homes they are moving into.",
  },
];

const OPTIONS = [
  {
    name: "Free listing",
    status: "Available now",
    live: true,
    points: [
      "Your ad in search results",
      "Photos, price and location",
      "Inquiries straight to your phone",
    ],
  },
  {
    name: "Featured listing",
    status: "Coming soon",
    live: false,
    points: [
      "Shown above free ads in its area",
      "Featured badge on the card",
      "Weekly views and inquiry report",
    ],
  },
  {
    name: "Homepage spotlight",
    status: "Coming soon",
    live: false,
    points: [
      "A place in the homepage listings",
      "Best for new projects and launches",
      "Booked by the week",
    ],
  },
];

const STEPS = [
  {
    title: "Tell us what you have",
    body: "Post your listing, or ask us to call you if you have many.",
  },
  {
    title: "We check it",
    body: "Our team reviews every ad before it goes live, so buyers can trust what they see.",
  },
  {
    title: "Your ad goes live",
    body: "It appears in search for its area, type and price range.",
  },
  {
    title: "Buyers get in touch",
    body: "Inquiries come to you by phone or message. You deal with them directly.",
  },
];

const REASONS = [
  {
    title: "Property and cars in one place",
    body: "People buying a home often need a car too. Your ad reaches both.",
  },
  {
    title: "Every ad is reviewed",
    body: "We check listings before they go live, which keeps fake and duplicate ads out.",
  },
  {
    title: "Measured in katha, decimal and sqft",
    body: "Listings use the units people in Bangladesh actually use, so buyers can compare easily.",
  },
  {
    title: "Built for phones",
    body: "Most buyers search on a mobile, so every page is made to work well on a small screen.",
  },
];

const FAQ = [
  {
    q: "Is it really free to post?",
    a: "Yes. Posting a listing is free. Paid promotion will be optional and is not available yet.",
  },
  {
    q: "When will featured listings be available?",
    a: "After the first version of the site launches. Leave your number below and we will tell you when it opens.",
  },
  {
    q: "How long does a review take?",
    a: "We aim to review new listings within one working day.",
  },
  {
    q: "Can I post cars as well as property?",
    a: "Yes. Cars for sale have their own category with make, model, year and mileage.",
  },
  {
    q: "I have many listings. Can you help me upload them?",
    a: "Yes. Use the form below and tell us roughly how many you have. We will get in touch to set you up.",
  },
];

export default function AdvertisePage() {
  return (
    <>
      <section className="bg-brand/10">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 py-14 sm:py-20">
          <span className="text-xs font-semibold uppercase tracking-wide text-brand">
            Advertise with Asset Index
          </span>
          <h1 className="max-w-2xl text-3xl font-bold text-balance sm:text-4xl">
            Get your property or car seen by people ready to buy
          </h1>
          <p className="max-w-xl text-subtle">
            List land, flats, houses, commercial space and cars for free.
            Featured promotion is on the way for owners, agents and developers
            who want more inquiries.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="#contact"
              className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-on-brand"
            >
              Talk to our team
            </a>
            <Link
              href="/search?vertical=property&purpose=sale"
              className="rounded-lg border border-line bg-surface px-6 py-2.5 text-sm font-semibold"
            >
              See live listings
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-6 text-xl font-semibold">Who it is for</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((a) => (
            <div
              key={a.title}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <h3 className="font-semibold">{a.title}</h3>
              <p className="mt-2 text-sm text-subtle">{a.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12">
        <h2 className="text-xl font-semibold">Ways to advertise</h2>
        <p className="mt-1 mb-6 text-sm text-subtle">
          Prices for paid options will be announced when they open.
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          {OPTIONS.map((o) => (
            <div
              key={o.name}
              className={`flex flex-col rounded-xl border bg-surface p-5 ${o.live ? "border-brand" : "border-line"}`}
            >
              <span
                className={`self-start rounded-full px-3 py-1 text-xs font-medium ${
                  o.live ? "bg-brand text-on-brand" : "bg-muted text-subtle"
                }`}
              >
                {o.status}
              </span>
              <h3 className="mt-3 text-lg font-semibold">{o.name}</h3>
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {o.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span aria-hidden className="text-brand">
                      ✓
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="mb-6 text-xl font-semibold">How it works</h2>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-on-brand">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-subtle">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-6 text-xl font-semibold">Why advertise here</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {REASONS.map((r) => (
            <div
              key={r.title}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <h3 className="font-semibold">{r.title}</h3>
              <p className="mt-2 text-sm text-subtle">{r.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-12">
        <h2 className="mb-4 text-xl font-semibold">Common questions</h2>
        <div className="flex flex-col gap-2">
          {FAQ.map((f) => (
            <details
              key={f.q}
              className="group rounded-xl border border-line bg-surface p-4"
            >
              <summary className="cursor-pointer list-none font-medium">
                <span className="mr-2 inline-block text-brand transition group-open:rotate-90">
                  ›
                </span>
                {f.q}
              </summary>
              <p className="mt-2 pl-5 text-sm text-subtle">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="contact" className="scroll-mt-4 bg-brand/10">
        <div className="mx-auto max-w-3xl px-4 py-12">
          <h2 className="text-xl font-semibold">Talk to our team</h2>
          <p className="mt-1 mb-6 text-sm text-subtle">
            Leave your number and we will call you back about posting or
            promoting your listings.
          </p>
          <div className="rounded-2xl bg-surface p-5 shadow-sm sm:p-6">
            <AdvertiseForm />
          </div>
        </div>
      </section>
    </>
  );
}
