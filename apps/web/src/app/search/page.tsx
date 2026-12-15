import type { Metadata } from "next";
import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { searchListings, type SearchParams } from "@/lib/api";

type Props = { searchParams: Promise<SearchParams> };

function heading(p: SearchParams) {
  if (p.vertical === "car") return "Cars for sale";
  const what = p.type
    ? `${p.type[0].toUpperCase()}${p.type.slice(1)}s`
    : "Properties";
  return `${what} ${p.purpose === "rent" ? "for rent" : p.purpose === "sale" ? "for sale" : ""}`.trim();
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  return { title: heading(await searchParams) };
}

/** Same search, another page number. */
function pageHref(p: SearchParams, page: number) {
  const qs = new URLSearchParams(
    Object.entries({ ...p, page: page > 1 ? String(page) : "" }).filter(
      ([, v]) => v !== undefined && v !== "",
    ) as [string, string][],
  ).toString();
  return `/search${qs ? `?${qs}` : ""}`;
}

function Pager({
  params,
  current,
  last,
}: {
  params: SearchParams;
  current: number;
  last: number;
}) {
  if (last <= 1) return null;
  const pages = Array.from({ length: last }, (_, i) => i + 1);
  const item = "rounded-lg border border-line px-3 py-1.5 text-sm";
  return (
    <nav
      aria-label="Pages"
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      {current > 1 && (
        <Link
          href={pageHref(params, current - 1)}
          className={`${item} hover:bg-muted`}
        >
          Previous
        </Link>
      )}
      {pages.map((n) =>
        n === current ? (
          <span
            key={n}
            aria-current="page"
            className={`${item} bg-brand text-on-brand border-transparent`}
          >
            {n}
          </span>
        ) : (
          <Link
            key={n}
            href={pageHref(params, n)}
            className={`${item} hover:bg-muted`}
          >
            {n}
          </Link>
        ),
      )}
      {current < last && (
        <Link
          href={pageHref(params, current + 1)}
          className={`${item} hover:bg-muted`}
        >
          Next
        </Link>
      )}
    </nav>
  );
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const result = await searchListings(params);
  const listings = result?.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold">{heading(params)}</h1>
      <p className="mb-6 text-sm text-subtle">
        {result
          ? `${result.meta.total} results`
          : "Search is not available right now."}
      </p>
      {listings.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-center text-subtle">
          No listings match this search yet.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
      {result && (
        <Pager
          params={params}
          current={result.meta.current_page}
          last={result.meta.last_page}
        />
      )}
    </div>
  );
}
