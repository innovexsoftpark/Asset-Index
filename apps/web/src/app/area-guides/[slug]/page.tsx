import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import { searchListings } from "@/lib/api";
import { AREA_GUIDES, getAreaGuide, mapsLink, type Place } from "@/lib/areaGuides";
import { formatDate } from "@/lib/guides";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return AREA_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getAreaGuide((await params).slug);
  if (!g) return {};
  return {
    title: `${g.name} area guide: homes, schools and hospitals`,
    description: g.tagline,
    alternates: { canonical: `/area-guides/${g.slug}` },
  };
}

const TOC = [
  { id: "highlights", label: "Highlights" },
  { id: "schools", label: "Schools" },
  { id: "universities", label: "Universities" },
  { id: "healthcare", label: "Hospitals and healthcare" },
  { id: "daily-life", label: "Daily life" },
  { id: "properties", label: "Properties here" },
] as const;

function PlaceList({ places, area }: { places: Place[]; area: string }) {
  return (
    <ol className="mt-5 grid gap-3 md:grid-cols-2">
      {places.map((p, i) => (
        <li
          key={p.name}
          className="flex gap-3 rounded-xl border border-line bg-surface p-4"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/10 text-sm font-semibold text-brand"
          >
            {i + 1}
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold">{p.name}</h3>
            <p className="mt-1 text-sm text-subtle">{p.note}</p>
            <a
              href={mapsLink(p.name, area)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-medium text-brand hover:underline"
            >
              View on Google Maps
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </li>
      ))}
    </ol>
  );
}

function SectionHeading({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="scroll-mt-28 text-2xl font-bold text-balance">
      {children}
    </h2>
  );
}

export default async function AreaGuidePage({ params }: Props) {
  const g = getAreaGuide((await params).slug);
  if (!g) notFound();

  // Match listings by location when we have one, otherwise by the area's name.
  const where: Record<string, string> = g.locationSlug
    ? { location: g.locationSlug }
    : { q: g.name };
  const [sale, rent, cars] = await Promise.all([
    searchListings({ vertical: "property", purpose: "sale", ...where }),
    searchListings({ vertical: "property", purpose: "rent", ...where }),
    searchListings({ vertical: "car", ...where }),
  ]);
  const listings = [...(sale?.data ?? []), ...(rent?.data ?? [])].slice(0, 6);
  const areaSearch = `/search?${new URLSearchParams({ vertical: "property", ...where })}`;
  const empty: Record<string, boolean> = {
    schools: g.schools.length === 0,
    universities: g.universities.length === 0,
    healthcare: g.healthcare.length === 0,
  };
  const toc = TOC.filter((t) => !empty[t.id]);

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-subtle">
            <Link href="/" className="hover:text-brand">
              Home
            </Link>{" "}
            ›{" "}
            <Link href="/area-guides" className="hover:text-brand">
              Area guides
            </Link>{" "}
            › {g.name}
          </nav>
          <h1 className="mt-3 text-3xl font-bold text-balance md:text-4xl">
            {g.name} area guide
          </h1>
          <p className="mt-2 max-w-2xl text-subtle">{g.tagline}</p>

          <dl className="mt-6 flex flex-wrap gap-3 text-sm">
            {[
              ["For sale", sale?.meta.total],
              ["For rent", rent?.meta.total],
              ["Cars", cars?.meta.total],
            ].map(([label, n]) => (
              <div
                key={label as string}
                className="rounded-lg border border-line bg-background px-4 py-2"
              >
                <dt className="text-subtle">{label}</dt>
                <dd className="text-lg font-semibold">{n ?? "–"}</dd>
              </div>
            ))}
          </dl>
          <Link
            href={areaSearch}
            className="mt-6 inline-flex h-11 items-center rounded-lg bg-brand px-5 text-sm font-semibold text-white hover:bg-brand/90"
          >
            View all properties in {g.name}
          </Link>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <nav aria-label="In this guide" className="rounded-xl border border-line p-4">
            <h2 className="text-sm font-semibold">In this guide</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {toc.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className="text-subtle hover:text-brand">
                    {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0 space-y-14">
          <section>
            <SectionHeading id="highlights">Highlights</SectionHeading>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {g.highlights.map((h) => (
                <div key={h.heading} className="rounded-xl border border-line bg-surface p-5">
                  <h3 className="font-semibold">{h.heading}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-subtle">{h.text}</p>
                </div>
              ))}
            </div>
          </section>

          {g.schools.length > 0 && (
          <section>
            <SectionHeading id="schools">Schools</SectionHeading>
            <p className="mt-2 text-subtle">
              Schools in and around {g.name}. Contact each school for admission
              dates, fees and which campus serves your address.
            </p>
            <PlaceList places={g.schools} area={g.name} />
          </section>
          )}

          {g.universities.length > 0 && (
          <section>
            <SectionHeading id="universities">Universities</SectionHeading>
            <p className="mt-2 text-subtle">
              {g.universitiesIntro ??
                `Universities and colleges in and around ${g.name}.`}
            </p>
            <PlaceList places={g.universities} area={g.name} />
          </section>
          )}

          {g.healthcare.length > 0 && (
          <section>
            <SectionHeading id="healthcare">Hospitals and healthcare</SectionHeading>
            <p className="mt-2 text-subtle">
              Hospitals residents use most. In an emergency, call 999.
            </p>
            <PlaceList places={g.healthcare} area={g.name} />
          </section>
          )}

          <section>
            <SectionHeading id="daily-life">Daily life</SectionHeading>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {g.daily.map((d) => (
                <div key={d.heading} className="rounded-xl border border-line bg-surface p-5">
                  <h3 className="font-semibold">{d.heading}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-subtle">{d.text}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <SectionHeading id="properties">{`Properties in ${g.name}`}</SectionHeading>
            {listings.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-line p-8 text-center text-subtle">
                No listings in {g.name} right now.{" "}
                <Link href="/post-property" className="text-brand hover:underline">
                  Post your property
                </Link>
                .
              </p>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((l) => (
                  <ListingCard key={l.id} listing={l} />
                ))}
              </div>
            )}
            <Link
              href={areaSearch}
              className="mt-6 inline-block text-sm font-semibold text-brand hover:underline"
            >
              See every property in {g.name} →
            </Link>
          </section>

          <p className="rounded-xl border border-dashed border-line p-5 text-sm text-subtle">
            Last checked {formatDate(g.updated)}. This guide is general
            information written by the Asset Index team. Places open, move and
            change, so confirm details yourself before you rent or buy. Spotted
            something out of date?{" "}
            <Link href="/about#contact" className="text-brand hover:underline">
              Tell us
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}
