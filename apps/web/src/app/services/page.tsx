import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Property services",
  description:
    "How Asset Index helps you find, rent, price and finance property in Bangladesh, buy a car, and reach buyers as a developer, agent or dealer.",
  alternates: { canonical: "/services" },
};

// Only services that work today are described here. Legal checks, surveys and
// inspections are planned; add them when a partner is in place. No figures,
// rates or results are claimed: none have been measured yet.
type Service = {
  id: string;
  title: string;
  intro: string;
  forWho: string;
  points: string[];
  steps: string[];
  note?: string;
  cta: { href: string; label: string };
};

const SERVICES: Service[] = [
  {
    id: "buy",
    title: "Find a property to buy",
    intro:
      "Search flats, houses, land and commercial space for sale across Bangladesh, and narrow the list down to the ones worth a visit.",
    forWho: "Families buying a first home, upgraders and investors.",
    points: [
      "Search by area, property type and keyword, and set a minimum and maximum price.",
      "Sizes in the units people actually use: sqft for flats, katha and decimal for land.",
      "Every listing has its own reference number, so you can quote it when you call or share it with family.",
      "Asking prices are shown in taka up front.",
    ],
    steps: [
      "Search by area, or pick a property type.",
      "Shortlist the listings that fit your budget.",
      "Message the seller or ask to visit from the listing page.",
    ],
    cta: { href: "/search?purpose=sale", label: "Browse properties for sale" },
  },
  {
    id: "rent",
    title: "Rent a home or a commercial space",
    intro:
      "Find a flat, a house, an office or a shop to rent, with the monthly rent shown on every listing.",
    forWho: "Tenants, families moving city, and businesses looking for space.",
    points: [
      "Monthly rent shown before you call, so you only contact places you can afford.",
      "Commercial space has its own search, separate from homes.",
      "Our renting guide explains advance, service charge and what to check in the agreement.",
    ],
    steps: [
      "Choose rent and the area you want.",
      "Compare rent, size and floor across listings.",
      "Ask the owner or agent to show you the place.",
    ],
    cta: { href: "/search?purpose=rent", label: "Browse properties for rent" },
  },
  {
    id: "visit",
    title: "Talk to the seller and book a visit",
    intro:
      "Contact owners and agents from the listing page. You can send a message, or ask to see the property on a day and time that suits you.",
    forWho: "Anyone who has found a listing they like.",
    points: [
      "Send a question straight from the listing, with its reference number attached.",
      "Pick a preferred date and time for a visit.",
      "Our team confirms visit requests by phone before you travel.",
    ],
    steps: [
      "Open the listing and choose Message or Ask to visit.",
      "Leave your name, phone number and question or preferred time.",
      "We call you back to confirm.",
    ],
    note: "We pass your message on; the deal itself is between you and the seller. Always check papers before paying anything.",
    cta: { href: "/search", label: "Find a listing" },
  },
  {
    id: "price-check",
    title: "Price check",
    intro:
      "See the typical asking price per square foot for an area, worked out from the ads on Asset Index, before you buy, sell or set a rent.",
    forWho: "Buyers checking an offer, and owners deciding on an asking price.",
    points: [
      "Choose sale or rent, the property type, the area and the size.",
      "Get a price range based on comparable ads, not a single guess.",
      "Use it as a starting point for your own negotiation.",
    ],
    steps: [
      "Enter the area, type and size.",
      "Read the range and how many similar listings it is based on.",
      "Compare it with the listings you are looking at.",
    ],
    note: "This is a guide from asking prices, not a certified valuation. A bank, a court or a sale deed may need a licensed surveyor.",
    cta: { href: "/valuation-tool", label: "Check a price" },
  },
  {
    id: "home-loan",
    title: "Home loan help",
    intro:
      "Work out a monthly instalment, see which banks offer home loans, and ask us for a free call to talk through your options.",
    forWho: "Buyers who need finance for a flat, a house or land.",
    points: [
      "Instalment calculator: price, down payment, interest rate and term.",
      "A list of banks in Bangladesh that offer home loans.",
      "A plain guide to what banks usually check: income, papers and the property itself.",
      "Leave your details and we call you back.",
    ],
    steps: [
      "Try a few amounts in the calculator.",
      "Look through the banks and the documents they ask for.",
      "Request a call and we help you compare current offers.",
    ],
    note: "Asset Index is not a bank and does not lend money. Rates and terms are set by each bank.",
    cta: { href: "/home-loan", label: "Open home loan help" },
  },
  {
    id: "cars",
    title: "Buy a car",
    intro:
      "Search cars for sale next to property, by make, model, year and mileage, without opening a second app.",
    forWho: "Anyone buying a new or used car.",
    points: [
      "Search by keyword and set a price range; each listing shows the make, model, year and mileage.",
      "Contact the seller from the listing page, the same way as for property.",
      "Our used car checklist covers papers, the engine and a test drive.",
    ],
    steps: [
      "Search cars and set your budget.",
      "Read the checklist before you go to see one.",
      "Message the seller to arrange a look and a test drive.",
    ],
    note: "Cars on Asset Index are for sale only.",
    cta: { href: "/cars", label: "Browse cars for sale" },
  },
  {
    id: "advertise",
    title: "Advertise with us",
    intro:
      "For developers, agents and car dealers who want more people to see their projects, listings and stock.",
    forWho: "Developers, real estate agents and car dealers.",
    points: [
      "Show your projects to people already searching in your area.",
      "Every ad is reviewed by our team before it goes live.",
      "Enquiries come to you by phone or message.",
    ],
    steps: [
      "Tell us what you want to promote.",
      "We suggest where and how to show it.",
      "Your ad goes live and buyers get in touch.",
    ],
    cta: { href: "/advertise", label: "Talk to us about advertising" },
  },
  {
    id: "guide",
    title: "Property guide",
    intro:
      "Plain-language articles on the questions people ask most before they buy, rent or sell.",
    forWho: "Anyone who wants to understand the process first.",
    points: [
      "Land papers and what to check before paying.",
      "Renting a flat: advance, agreement and moving in.",
      "Land units: katha, decimal, bigha and sqft.",
      "Buying a used car.",
    ],
    steps: [
      "Pick the guide that matches your next step.",
      "Keep the checklist open while you visit or call.",
    ],
    cta: { href: "/news", label: "Read the guides" },
  },
];

const FAQ = [
  {
    q: "Do I pay to use these services?",
    a: "Searching, price check, the loan calculator, the guides and contacting sellers are free.",
  },
  {
    q: "Does Asset Index check the property or its papers?",
    a: "We review every listing before it goes live, but we do not inspect properties or verify ownership. Check the papers yourself, or with a lawyer, before you pay anything.",
  },
  {
    q: "Who confirms a visit I booked?",
    a: "Our team calls you to confirm the time with the seller before you travel.",
  },
  {
    q: "Can I rent a car on Asset Index?",
    a: "No. Cars are listed for sale only.",
  },
];

export default function ServicesPage() {
  return (
    <>
      {/* Owner's office photo, right under the header, edge to edge.
          Shown whole (never cropped), so its height follows its width. */}
      <div className="w-full bg-surface">
        <Image
          src="/services/hero.jpg"
          alt="Asset Index advisers at the office desk helping a family plan a property purchase while another buyer checks listings on a tablet"
          width={2688}
          height={1512}
          quality={90}
          priority
          sizes="100vw"
          className="block h-auto w-full"
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10">
        <header className="max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            Property services
          </h1>
          <p className="mt-3 text-lg text-subtle">
            Everything Asset Index does to help you find, price and pay for a
            property or a car in Bangladesh, in one place. Here is what each
            service does, who it is for and how to use it.
          </p>
        </header>

        {/* Jump list */}
        <nav aria-label="Services on this page" className="mt-8">
          <ul className="flex flex-wrap gap-2">
            {SERVICES.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="inline-flex rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-medium hover:border-brand hover:text-brand"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-10 grid gap-6">
          {SERVICES.map((s, i) => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-title`}
              className="scroll-mt-24 rounded-2xl border border-line bg-surface p-6 md:p-8"
            >
              <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                    Service {i + 1}
                  </p>
                  <h2
                    id={`${s.id}-title`}
                    className="mt-1 text-2xl font-semibold tracking-tight"
                  >
                    {s.title}
                  </h2>
                  <p className="mt-3 text-subtle">{s.intro}</p>
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">For: </span>
                    {s.forWho}
                  </p>
                  <ul className="mt-5 grid gap-2.5 text-sm">
                    {s.points.map((p) => (
                      <li key={p} className="flex gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand"
                        />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="min-w-0 rounded-xl bg-brand/5 p-5">
                  <h3 className="font-semibold">How it works</h3>
                  <ol className="mt-3 grid gap-3 text-sm">
                    {s.steps.map((step, n) => (
                      <li key={step} className="flex gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-on-brand">
                          {n + 1}
                        </span>
                        <span className="pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>
                  {s.note && (
                    <p className="mt-4 border-t border-line pt-4 text-xs text-subtle">
                      {s.note}
                    </p>
                  )}
                  <Link
                    href={s.cta.href}
                    className="mt-5 inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90"
                  >
                    {s.cta.label}
                  </Link>
                </div>
              </div>
            </section>
          ))}
        </div>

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

        <section className="mt-14 rounded-2xl bg-brand/10 p-6 md:p-8">
          <h2 className="text-xl font-semibold">Not sure where to start?</h2>
          <p className="mt-2 max-w-2xl text-sm text-subtle">
            Tell us what you are looking for and our team will point you to the
            right service.
          </p>
          <Link
            href="/about#contact"
            className="mt-4 inline-flex h-10 items-center rounded-lg border border-brand px-4 text-sm font-semibold text-brand hover:bg-brand hover:text-on-brand"
          >
            Contact our team
          </Link>
        </section>
      </div>
    </>
  );
}
