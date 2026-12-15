import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Cookie policy",
  description:
    "What Asset Index stores in your browser, and the analytics and advertising cookies used when they are switched on.",
  alternates: { canonical: "/cookies" },
};

// Keep this in step with src/lib/session.ts and src/components/Analytics.tsx.
export default function CookiesPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 leading-relaxed">
      <h1 className="text-3xl font-bold">Cookie policy</h1>
      <p className="mt-2 text-sm text-subtle">Last updated: 1 December 2026</p>

      <h2 className="mt-8 text-xl font-semibold">What we store ourselves</h2>
      <p className="mt-2">
        When you sign in, your browser keeps a sign-in key so you stay signed
        in. It stays on your device until you sign out, and is not used for
        advertising. Searching and reading ads needs no sign-in.
      </p>

      <h2 className="mt-8 text-xl font-semibold">Analytics and advertising</h2>
      <p className="mt-2">
        If we switch them on, we use Google Analytics to count visits and form
        submissions, and the Meta (Facebook) Pixel to measure our ads. These
        services set their own cookies. Their policies:
      </p>
      <ul className="mt-2 list-disc space-y-2 pl-6">
        <li>
          <a
            className="text-brand underline"
            href="https://policies.google.com/technologies/cookies"
            target="_blank"
            rel="noopener noreferrer"
          >
            How Google uses cookies
          </a>
        </li>
        <li>
          <a
            className="text-brand underline"
            href="https://www.facebook.com/privacy/policies/cookies/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Meta cookies policy
          </a>
        </li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Your choices</h2>
      <p className="mt-2">
        You can block or delete cookies in your browser settings. The site still
        works for searching; you will need to sign in again.
      </p>

      <p className="mt-8">
        More detail is in our{" "}
        <Link href="/privacy" className="text-brand underline">
          privacy policy
        </Link>
        .
      </p>
    </article>
  );
}
