import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Listing disclaimer",
  description:
    "Ads on Asset Index are posted by their owners and agents. What we check, what we do not, and what to check yourself before paying.",
  alternates: { canonical: "/disclaimer" },
};

export default function DisclaimerPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 leading-relaxed">
      <h1 className="text-3xl font-bold">Listing disclaimer</h1>
      <p className="mt-2 text-sm text-subtle">Last updated: 1 December 2026</p>

      <p className="mt-6">
        Every ad on Asset Index is written by the owner, agent or developer who
        posted it. We review each ad before it goes live, but we do not inspect
        the property or car, and we do not check land records, titles or
        registration papers.
      </p>

      <h2 className="mt-8 text-xl font-semibold">
        Prices and estimates are a guide
      </h2>
      <p className="mt-2">
        Prices are set by the seller. Our price check and home loan calculator
        give estimates only. They are not a valuation, an offer of credit or
        financial advice.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Check before you pay</h2>
      <ul className="mt-2 list-disc space-y-2 pl-6">
        <li>See the property or car in person.</li>
        <li>
          For land and flats, check the deed, mutation (khatian), and recent tax
          receipts, and ask a lawyer to search the title.
        </li>
        <li>For cars, check the registration, tax token and fitness papers.</li>
        <li>Never send an advance before you have done these checks.</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Report a problem</h2>
      <p className="mt-2">
        If an ad looks false or the seller asks for money up front, tell us at{" "}
        <a
          className="text-brand underline"
          href="mailto:info.assetindex@gmail.com"
        >
          info.assetindex@gmail.com
        </a>{" "}
        or on WhatsApp 01977-179498, with the ad&apos;s reference number. See
        also our{" "}
        <Link href="/terms" className="text-brand underline">
          terms of use
        </Link>
        .
      </p>
    </article>
  );
}
