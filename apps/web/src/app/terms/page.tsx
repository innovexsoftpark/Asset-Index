import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of use",
  description:
    "The rules for searching, posting ads and contacting sellers on Asset Index.",
  alternates: { canonical: "/terms" },
};

// Plain-language terms. Have a Bangladeshi lawyer review them before launch,
// and update the date whenever the wording changes.
export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 leading-relaxed">
      <h1 className="text-3xl font-bold">Terms of use</h1>
      <p className="mt-2 text-sm text-subtle">Last updated: 1 December 2026</p>

      <p className="mt-6">
        Asset Index is a listing website run by Innovex Softpark in Bangladesh.
        By using the site you agree to these terms. If you do not agree, please
        do not use the site.
      </p>

      <h2 className="mt-8 text-xl font-semibold">What Asset Index does</h2>
      <p className="mt-2">
        We show ads for property and cars posted by owners, agents and
        developers, and pass your messages and visit requests to them. We are
        not a party to any sale, rent or loan agreed between you and another
        user, and we do not hold money for either side.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Your account</h2>
      <ul className="mt-2 list-disc space-y-2 pl-6">
        <li>Give your real name and a phone number or email you use.</li>
        <li>Keep your password private. You are responsible for your ads.</li>
        <li>
          We may suspend an account that posts false, duplicate or unlawful ads,
          or that misuses other users&apos; contact details.
        </li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Posting an ad</h2>
      <ul className="mt-2 list-disc space-y-2 pl-6">
        <li>
          Only post property or a car that you own or have the owner&apos;s
          permission to advertise.
        </li>
        <li>
          Price, size, location and photos must describe the real item. Do not
          use photos you do not have the right to use.
        </li>
        <li>
          Every ad is reviewed before it is published. We may edit, refuse or
          remove an ad that breaks these terms.
        </li>
        <li>Cars on Asset Index are for sale only, not for rent.</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Contacting sellers</h2>
      <p className="mt-2">
        Use the contact details you receive only to ask about that ad. Do not
        send spam or share them with anyone else.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Before you pay anyone</h2>
      <p className="mt-2">
        Check the documents, see the property or car in person, and confirm who
        the owner is before you pay any money. Read our{" "}
        <Link href="/disclaimer" className="text-brand underline">
          listing disclaimer
        </Link>
        .
      </p>

      <h2 className="mt-8 text-xl font-semibold">Your data</h2>
      <p className="mt-2">
        How we use your details is explained in our{" "}
        <Link href="/privacy" className="text-brand underline">
          privacy policy
        </Link>{" "}
        and{" "}
        <Link href="/cookies" className="text-brand underline">
          cookie policy
        </Link>
        .
      </p>

      <h2 className="mt-8 text-xl font-semibold">Changes and contact</h2>
      <p className="mt-2">
        We may update these terms; the date at the top shows the latest version.
        Questions:{" "}
        <a
          className="text-brand underline"
          href="mailto:info.assetindex@gmail.com"
        >
          info.assetindex@gmail.com
        </a>{" "}
        or 01971-871496 / 09697-729498.
      </p>
    </article>
  );
}
