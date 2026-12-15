import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Property services",
  description:
    "Free tools from Asset Index: check what a property is worth, work out a home loan instalment, post an ad or advertise your business.",
  alternates: { canonical: "/services" },
};

// Only services that work today are listed here. Legal checks and inspections
// are planned; add them when a partner is in place.
const SERVICES = [
  {
    href: "/valuation",
    title: "Price check",
    body: "See the typical asking price per square foot for an area, from the ads on Asset Index.",
  },
  {
    href: "/home-loan",
    title: "Home loan calculator",
    body: "Work out a monthly instalment from the price, your down payment, the rate and the term, and ask us to call you back.",
  },
  {
    href: "/post-property",
    title: "Post a free ad",
    body: "List land, a flat, a house, commercial space or a car for sale. Every ad is reviewed before it goes live.",
  },
  {
    href: "/advertise",
    title: "Advertise with us",
    body: "For developers, agents and dealers who want more people to see their projects.",
  },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold">Property services</h1>
      <p className="mt-2 max-w-2xl text-subtle">
        Free tools to help you buy, sell or rent with confidence.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {SERVICES.map((s) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="block h-full rounded-xl border border-line bg-surface p-5 hover:border-brand"
            >
              <h2 className="text-lg font-semibold">{s.title}</h2>
              <p className="mt-1 text-sm text-subtle">{s.body}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
