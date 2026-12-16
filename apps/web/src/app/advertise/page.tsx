import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AdvertiseForm } from "@/components/AdvertiseForm";
import { OfficeAddress } from "@/components/OfficeAddress";

export const metadata: Metadata = {
  alternates: { canonical: "/advertise" },
  title: "Advertise and promote your property",
  description:
    "Post land, flats, houses, commercial space and cars for free, or let our team promote your listing on social media to reach more serious buyers and tenants.",
};

const PROMO_FEATURES = [
  {
    title: "The right people see it",
    body: "We aim your ad at people by area, age, interests and what they have been looking at, so it reaches likely buyers or tenants instead of everyone.",
  },
  {
    title: "Ads designed for you",
    body: "Our team turns your photos and details into clear ad images, short videos and captions made for Facebook and Instagram.",
  },
  {
    title: "Shown on the platforms people use",
    body: "Your ad can run on Facebook, Instagram, YouTube and TikTok, as well as on the Asset Index website.",
  },
  {
    title: "Inquiries come straight to you",
    body: "Interested people call or message you directly. No middleman sits between you and the buyer.",
  },
  {
    title: "We watch and improve it",
    body: "While the campaign runs we check how it is doing, adjust it, and send you a simple report of views and inquiries.",
  },
];

const PROMO_STEPS = [
  {
    title: "Send us your listing",
    body: "Share the details, price, location and good photos of your property or car.",
  },
  {
    title: "We plan the campaign",
    body: "We agree a budget and length with you, then prepare the ads and choose who should see them.",
  },
  {
    title: "Your ad goes live",
    body: "The campaign starts on the chosen platforms and on Asset Index.",
  },
  {
    title: "You get inquiries",
    body: "People who are interested contact you. We share how the campaign is going along the way.",
  },
];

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
    name: "Social media boost",
    status: "Price on request",
    live: false,
    points: [
      "Ads made for you by our team",
      "Run on Facebook, Instagram and more",
      "Budget and length agreed with you",
      "Report of views and inquiries",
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
    title: "One team does it all",
    body: "From the ad design to the targeting and the report, you deal with one team and do not need an agency.",
  },
  {
    title: "Clear terms",
    body: "You see what a promotion includes and what it costs before it starts. Nothing is charged without your agreement.",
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
    q: "What is a social media boost?",
    a: "Our team makes ads for your listing and runs them on Facebook, Instagram and other platforms, aimed at people likely to buy or rent. Interested people then contact you.",
  },
  {
    q: "How much does a boost cost?",
    a: "It depends on the budget and how long the campaign runs. Tell us about your listing using the form below and we will give you a price before anything starts.",
  },
  {
    q: "Do you promise my property will sell?",
    a: "No. A boost puts your listing in front of more of the right people, but the sale depends on the price, the property and the market. We will not promise a result we cannot control.",
  },
  {
    q: "Can I boost a car?",
    a: "Yes, cars for sale can be promoted too. Cars are listed for sale only, not for rent.",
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
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 sm:py-16 lg:grid-cols-2">
          <div className="flex flex-col items-start gap-5">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand">
              Advertise with Asset Index
            </span>
            <h1 className="max-w-2xl text-3xl font-bold text-balance sm:text-4xl">
              Get your property or car in front of serious buyers across
              Bangladesh
            </h1>
            <p className="max-w-xl text-subtle">
              Post land, flats, houses, commercial space and cars for free. When
              you want more inquiries, our team can promote your listing on
              social media and bring interested people straight to you.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="#contact"
                className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-on-brand"
              >
                Promote my listing
              </a>
              <Link
                href="/post-property"
                className="rounded-lg border border-line bg-surface px-6 py-2.5 text-sm font-semibold"
              >
                Post your listing
              </Link>
            </div>
          </div>
          <Image
            src="/about/living-room.jpg"
            alt="A bright, furnished living room"
            width={1200}
            height={800}
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="h-64 w-full rounded-2xl object-cover sm:h-80"
          />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-xl font-semibold sm:text-2xl">
          Promote your listing on social media
        </h2>
        <p className="mt-2 mb-6 max-w-2xl text-sm text-subtle">
          Most buyers and tenants scroll Facebook and Instagram every day. We
          put your listing where they already are, and you spend your time
          talking to the people who reply.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROMO_FEATURES.map((f, i) => (
            <div
              key={f.title}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand/10 text-sm font-bold text-brand">
                {i + 1}
              </span>
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-subtle">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12">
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
          Posting is free. For paid options, talk to our team: prices depend on
          the listing, the budget and how long it runs.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              <ul className="mt-3 flex flex-1 flex-col gap-2 text-sm">
                {o.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span aria-hidden className="text-brand">
                      ✓
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
              <a
                href={o.live ? "/post-property" : "#contact"}
                className={`mt-4 rounded-lg px-4 py-2 text-center text-sm font-semibold ${
                  o.live
                    ? "bg-brand text-on-brand"
                    : "border border-line hover:border-brand"
                }`}
              >
                {o.live ? "Post your listing" : "Ask about this"}
              </a>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-xl font-semibold">How a promotion works</h2>
          <p className="mt-1 mb-6 text-sm text-subtle">
            Four simple steps from your listing to inquiries.
          </p>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PROMO_STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-on-brand">
                  {String(i + 1).padStart(2, "0")}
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
        <h2 className="mb-6 text-xl font-semibold">How a free listing works</h2>
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand text-sm font-bold text-brand">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-subtle">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12">
        <h2 className="mb-6 text-xl font-semibold">Why advertise with us</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

      <section className="bg-brand text-on-brand">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-balance">
              Ready to reach more buyers?
            </h2>
            <p className="mt-1 text-sm opacity-90">
              Tell us about your listing and we will call you with a plan and
              a price.
            </p>
          </div>
          <a
            href="#contact"
            className="shrink-0 rounded-lg bg-surface px-6 py-2.5 text-sm font-semibold text-brand"
          >
            Get started
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12">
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
          <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-xl bg-surface p-4">
              <p className="text-subtle">Email</p>
              <a
                href="mailto:info.assetindex@gmail.com"
                className="font-semibold break-all hover:text-brand"
              >
                info.assetindex@gmail.com
              </a>
            </div>
            <div className="rounded-xl bg-surface p-4">
              <p className="text-subtle">Phone</p>
              <a
                href="tel:+8801971871496"
                className="font-semibold hover:text-brand"
              >
                01971-871496
              </a>
            </div>
            <div className="rounded-xl bg-surface p-4">
              <p className="text-subtle">WhatsApp</p>
              <a
                href="https://wa.me/8801977179498"
                className="font-semibold hover:text-brand"
              >
                01977-179498
              </a>
            </div>
            <div className="rounded-xl bg-surface p-4 sm:col-span-3">
              <p className="text-subtle">Office</p>
              <p className="font-semibold"><OfficeAddress /></p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
