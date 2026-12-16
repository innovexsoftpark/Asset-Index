import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "What Asset Index collects when you use the site, why, how long we keep it and how to ask us to delete it.",
  alternates: { canonical: "/privacy" },
};

// Plain statement of what this site actually does with personal data.
// Update it whenever a new form, tracker or service is added.
export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 leading-relaxed">
      <h1 className="text-3xl font-bold">Privacy policy</h1>
      <p className="mt-2 text-sm text-subtle">Last updated: 1 December 2026</p>

      <h2 className="mt-8 text-xl font-semibold">Who we are</h2>
      <p className="mt-2">
        Asset Index is run by Innovex Softpark in Bangladesh. For any privacy
        question, email{" "}
        <a
          className="text-brand underline"
          href="mailto:info.assetindex@gmail.com"
        >
          info.assetindex@gmail.com
        </a>{" "}
        or call 01971-871496 / 09697-729498.
      </p>

      <h2 className="mt-8 text-xl font-semibold">What we collect and why</h2>
      <ul className="mt-2 list-disc space-y-2 pl-6">
        <li>
          <strong>Account details</strong> (name, email, phone, password stored
          encrypted) so you can post and manage listings.
        </li>
        <li>
          <strong>Listings you post</strong>, which are shown publicly once
          approved.
        </li>
        <li>
          <strong>
            Messages, visit requests, call-back and home loan requests
          </strong>{" "}
          (name, phone, optional email, your message and preferred time) so our
          team and the seller can reply to you.
        </li>
        <li>
          <strong>Newsletter email</strong>, only if you subscribe, to send you
          new listings and guides.
        </li>
        <li>
          <strong>Visit statistics</strong>, only if analytics is switched on:
          pages viewed and forms sent, to understand what works. Advertising
          platforms may also set cookies to measure our ads.
        </li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Who sees it</h2>
      <p className="mt-2">
        Our team, and the seller of a listing you contact. We do not sell your
        personal data. Our hosting and analytics providers process it on our
        behalf.
      </p>

      <h2 className="mt-8 text-xl font-semibold">How long we keep it</h2>
      <p className="mt-2">
        Account data while your account is open. Enquiries and requests for up
        to two years, then we delete them. Newsletter emails until you
        unsubscribe.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Your choices</h2>
      <p className="mt-2">
        You can ask us to show, correct or delete what we hold about you, or to
        stop sending the newsletter, by emailing us. We reply within 30 days.
      </p>

      <p className="mt-10">
        <Link href="/about#contact" className="text-brand underline">
          Contact us
        </Link>
      </p>
    </article>
  );
}
