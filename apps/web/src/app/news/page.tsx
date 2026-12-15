import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES, formatDate } from "@/lib/guides";

export const metadata: Metadata = {
  alternates: { canonical: "/news" },
  title: "Guides and news",
  description:
    "Practical guides for buying, renting and selling property and cars in Bangladesh, from Asset Index.",
};

export default function NewsPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <h1 className="text-3xl font-bold text-balance">Guides and news</h1>
          <p className="mt-2 max-w-2xl text-subtle">
            Short, practical guides for buying, renting and selling. Market news
            from our team will appear here too.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <ul className="grid gap-4 md:grid-cols-2">
          {GUIDES.map((g) => (
            <li key={g.slug}>
              <Link
                href={`/news/${g.slug}`}
                className="flex h-full flex-col gap-2 rounded-xl border border-line bg-surface p-5 hover:border-brand"
              >
                <span className="text-xs font-semibold uppercase tracking-wide text-brand">
                  {g.topic}
                </span>
                <h2 className="text-lg font-semibold">{g.title}</h2>
                <p className="text-sm text-subtle">{g.summary}</p>
                <span className="mt-auto text-xs text-subtle">
                  Updated {formatDate(g.updated)}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-8 rounded-xl border border-dashed border-line p-6 text-sm text-subtle">
          <h2 className="font-semibold text-foreground">Market news</h2>
          <p className="mt-1">
            No news posts yet. When our team publishes updates on prices, new
            projects and rules, they will be listed here.
          </p>
        </div>
      </section>
    </>
  );
}
