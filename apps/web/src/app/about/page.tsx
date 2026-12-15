import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { OfficeAddress } from "@/components/OfficeAddress";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "About us",
  description:
    "Asset Index is a marketplace for land, flats, houses, commercial space and cars across Bangladesh.",
};

const OFFER = [
  {
    title: "Property to buy and rent",
    body: "Flats, houses, land and commercial space, with prices in taka and sizes in sqft, katha or decimal.",
  },
  {
    title: "Cars in the same place",
    body: "Search cars by make, model, year and mileage, without opening a second app.",
  },
  {
    title: "Talk to the seller directly",
    body: "Contact owners and agents yourself. We do not sit between you and the person you are dealing with.",
  },
  {
    title: "Search that fits how you look",
    body: "Filter by area, type, budget and size, and narrow down to what you actually need.",
  },
];

const PROMISES = [
  {
    title: "Reviewed before it goes live",
    body: "Every new listing is checked by our team before it appears on the site.",
  },
  {
    title: "Clear prices",
    body: "Listings show the asking price or monthly rent up front, so there are no surprises when you call.",
  },
  {
    title: "Free to post",
    body: "Owners can list a property or car without paying. Optional promotion will come later.",
  },
];

const TOOLS = [
  {
    href: "/news",
    title: "Property guide",
    body: "Plain-language guides on land papers, renting a flat, land units and buying a used car.",
  },
  {
    href: "/home-loan",
    title: "Home loan",
    body: "Work out your monthly instalment, see which banks offer home loans and ask us for a free call.",
  },
  {
    href: "/valuation-tool",
    title: "Price check",
    body: "Get a rough idea of what a flat or plot is worth before you make or accept an offer.",
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Owner's banner, shown whole (not cropped) because it carries its own text. */}
      <div className="w-full bg-surface">
        <Image
          src="/about/banner.jpg"
          alt="Find your dream asset: a modern house, two cars and a plot of land marked out on green fields"
          width={5158}
          height={832}
          priority
          sizes="100vw"
          className="h-auto w-full"
        />
      </div>

      <section className="bg-brand/10">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-14 sm:py-20">
          <span className="text-xs font-semibold uppercase tracking-wide text-brand">
            About us
          </span>
          <h1 className="max-w-2xl text-3xl font-bold text-balance sm:text-4xl">
            A simpler way to find a home, a plot or a car in Bangladesh
          </h1>
          <p className="max-w-xl text-subtle">
            Asset Index brings land, flats, houses, commercial space and cars
            together in one marketplace, so buyers, tenants and sellers can find
            each other without the runaround.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:gap-12">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">Why Asset Index?</h2>
          <div className="mt-3 flex flex-col gap-3 text-subtle">
            <p>
              Looking for a place to live or a plot to buy usually means
              scrolling through social media groups, calling numbers that no
              longer answer and finding out the price only at the end of the
              call.
            </p>
            <p>
              We are building Asset Index to make that easier: real listings,
              clear prices and a direct line to the person selling or renting.
              And because a move often comes with a new car, we put cars on the
              same site.
            </p>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
          <Image
            src="/about/dhaka.jpg"
            alt="Aerial view of Dhaka along Hatirjheel lake"
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover object-[50%_35%]"
          />
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-2xl font-bold">What you can do here</h2>
          <p className="mt-2 max-w-2xl text-subtle">
            Search, compare and contact the seller in one place. Every new
            listing is checked by our team before it goes live.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OFFER.map((o) => (
              <div
                key={o.title}
                className="rounded-xl border border-line bg-background p-5"
              >
                <h3 className="font-semibold">{o.title}</h3>
                <p className="mt-2 text-sm text-subtle">{o.body}</p>
              </div>
            ))}
          </div>
          <h3 className="mt-10 text-lg font-semibold">
            Tools to help you decide
          </h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {TOOLS.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className="group rounded-xl border border-line bg-background p-5 hover:border-brand"
              >
                <span className="font-semibold group-hover:text-brand">
                  {t.title} <span aria-hidden="true">→</span>
                </span>
                <p className="mt-2 text-sm text-subtle">{t.body}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:gap-12">
        <div className="relative order-last aspect-[16/10] overflow-hidden rounded-2xl md:order-first">
          <Image
            src="/about/living-room.jpg"
            alt="A bright, furnished living room"
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">About your search</h2>
          <div className="mt-3 flex flex-col gap-3 text-subtle">
            <p>
              Choose what you want (to buy, to rent, or a car), then narrow it
              down by area, type, budget and size. Each listing shows the price and
              the size in the unit people use locally: sqft, katha or
              decimal.
            </p>
            <p>
              When something fits, message the owner or agent, or book a visit,
              straight from the listing. Not sure where to start, or selling
              yourself? Call or message us and we will help.
            </p>
          </div>
          <Link
            href="/search?vertical=property&purpose=sale"
            className="mt-5 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand"
          >
            View all properties
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-2">
        <h2 className="text-2xl font-bold">What we promise</h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {PROMISES.map((p) => (
            <li
              key={p.title}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <h3 className="font-semibold">{p.title}</h3>
              <p className="mt-1 text-sm text-subtle">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 pt-12 md:grid-cols-2">
        <div>
          <h2 className="text-xl font-semibold">Who we are</h2>
          <p className="mt-3 text-subtle">
            Asset Index is built and run by Innovex Softpark. We look after the
            website, review new listings and answer questions from buyers,
            tenants and sellers.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-semibold">Your safety comes first</h2>
          <p className="mt-3 text-subtle">
            Always see a property or car in person before you pay anything.
            Asset Index never asks you for a booking fee or deposit by phone. If
            someone uses our name to ask you for money, please call or email us
            using the contact details below.
          </p>
        </div>
      </section>

      <section id="contact" className="mx-auto max-w-6xl px-4 pt-12">
        <h2 className="text-xl font-semibold">Contact us</h2>
        <p className="mt-2 max-w-xl text-subtle">
          Questions about a listing, your account or advertising? Call or email
          us and we will get back to you.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <div className="inline-flex flex-col rounded-xl border border-line bg-surface p-4">
            <span className="text-xs font-medium uppercase tracking-wide text-subtle">
              Phone
            </span>
            <a
              href="tel:+8801971871496"
              className="mt-1 font-semibold text-brand"
            >
              01971-871496
            </a>
          </div>
          <div className="inline-flex flex-col rounded-xl border border-line bg-surface p-4">
            <span className="text-xs font-medium uppercase tracking-wide text-subtle">
              WhatsApp
            </span>
            <a
              href="https://wa.me/8801977179498"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 font-semibold text-brand"
            >
              01977-179498
            </a>
          </div>
          <div className="inline-flex flex-col rounded-xl border border-line bg-surface p-4">
            <span className="text-xs font-medium uppercase tracking-wide text-subtle">
              Email
            </span>
            <a
              href="mailto:info.assetindex@gmail.com"
              className="mt-1 break-all font-semibold text-brand"
            >
              info.assetindex@gmail.com
            </a>
          </div>
          <div className="inline-flex flex-col rounded-xl border border-line bg-surface p-4">
            <span className="text-xs font-medium uppercase tracking-wide text-subtle">
              Office
            </span>
            <span className="mt-1 font-semibold text-brand">
              <OfficeAddress />
            </span>
          </div>
          <div className="inline-flex flex-col rounded-xl border border-line bg-surface p-4">
            <span className="text-xs font-medium uppercase tracking-wide text-subtle">
              LinkedIn
            </span>
            <a
              href="https://www.linkedin.com/in/asset-index-6a4148453/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 font-semibold text-brand"
            >
              Follow Asset Index
            </a>
          </div>
          <div className="inline-flex flex-col rounded-xl border border-line bg-surface p-4">
            <span className="text-xs font-medium uppercase tracking-wide text-subtle">
              Facebook
            </span>
            <a
              href="https://www.facebook.com/assetindexbd"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 font-semibold text-brand"
            >
              facebook.com/assetindexbd
            </a>
          </div>
          <div className="inline-flex flex-col rounded-xl border border-line bg-surface p-4">
            <span className="text-xs font-medium uppercase tracking-wide text-subtle">
              YouTube
            </span>
            <a
              href="https://www.youtube.com/@assetindex-g6r"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 font-semibold text-brand"
            >
              Watch on YouTube
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-10">
        <div className="max-w-2xl rounded-2xl border border-line bg-surface p-6">
          <h3 className="text-lg font-semibold">Or send us a message</h3>
          <p className="mt-1 mb-4 text-sm text-subtle">
            Leave your number and we will call you back.
          </p>
          <ContactForm />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-col items-start gap-4 rounded-2xl bg-brand/10 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="text-xl font-semibold">Ready to start?</h2>
            <p className="mt-1 text-sm text-subtle">
              Browse what is listed today, or tell us about yours.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/search?vertical=property&purpose=sale"
              className="rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-on-brand"
            >
              Browse listings
            </Link>
            <Link
              href="/advertise"
              className="rounded-lg border border-line bg-surface px-6 py-2.5 text-sm font-semibold"
            >
              Advertise with us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
