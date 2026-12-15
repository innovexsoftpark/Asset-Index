import type { Metadata } from "next";
import Link from "next/link";
import { AREA_GUIDES, COMING_SOON } from "@/lib/areaGuides";

export const metadata: Metadata = {
  alternates: { canonical: "/area-guides" },
  title: "Area guides",
  description:
    "What it is like to live in each area: homes, schools, hospitals, transport and daily life, from Asset Index.",
};

export default function AreaGuidesPage() {
  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <h1 className="text-3xl font-bold text-balance">Area guides</h1>
          <p className="mt-2 max-w-2xl text-subtle">
            Before you rent or buy, see what an area is like to live in: the
            kinds of homes, schools, hospitals, transport and daily life.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-10">
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {AREA_GUIDES.map((g) => (
            <li key={g.slug}>
              <Link
                href={`/area-guides/${g.slug}`}
                className="flex h-full flex-col gap-2 rounded-xl border border-line bg-surface p-5 hover:border-brand"
              >
                <span className="text-xs font-semibold uppercase tracking-wide text-brand">
                  Dhaka
                </span>
                <h2 className="text-lg font-semibold">{g.name}</h2>
                <p className="text-sm text-subtle">{g.tagline}</p>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 rounded-xl border border-dashed border-line p-6 text-sm text-subtle">
          <h2 className="font-semibold text-foreground">Coming soon</h2>
          <p className="mt-1">{COMING_SOON.join(", ")}.</p>
        </div>
      </section>
    </>
  );
}
