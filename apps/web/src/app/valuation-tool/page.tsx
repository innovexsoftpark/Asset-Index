import type { Metadata } from "next";
import Link from "next/link";
import {
  formatBDT,
  getLocations,
  getValuation,
  groupAreas,
  type Location,
  type Valuation,
  type ValuationQuery,
} from "@/lib/api";

export const metadata: Metadata = {
  alternates: { canonical: "/valuation-tool" },
  title: "Valuation Tool",
  description:
    "Get a free, instant price range for a flat, house, plot or commercial space in Bangladesh, based on the asking prices of similar listings on Asset Index.",
};

type Props = { searchParams: Promise<ValuationQuery> };

const TYPES = [
  { value: "flat", label: "Flat" },
  { value: "house", label: "House" },
  { value: "land", label: "Land / plot" },
  { value: "commercial", label: "Commercial space" },
];

const UNITS = [
  { value: "sqft", label: "sqft" },
  { value: "katha", label: "katha" },
  { value: "decimal", label: "decimal" },
  { value: "bigha", label: "bigha" },
];

const EXAMPLE =
  "/valuation-tool?purpose=sale&type=flat&location=dhaka-mirpur&size=1200&size_unit=sqft#result";

const FIELD =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm";

function isComplete(q: ValuationQuery): q is Required<ValuationQuery> {
  return Boolean(q.purpose && q.type && q.location && q.size && q.size_unit);
}

export default async function ValuationPage({ searchParams }: Props) {
  const q = await searchParams;
  const [locations, valuation] = await Promise.all([
    getLocations(),
    isComplete(q) ? getValuation(q) : Promise.resolve(null),
  ]);
  const areas = groupAreas(locations);

  return (
    <>
      <section className="bg-brand/10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-[1fr_minmax(0,28rem)] lg:items-start">
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-wide text-brand">
              Valuation Tool
            </p>
            <h1 className="mt-2 max-w-xl text-3xl font-bold text-balance sm:text-4xl">
              What is your property worth today?
            </h1>
            <p className="mt-4 max-w-xl text-subtle">
              Tell us what you have and where it is. We compare it with the
              asking prices of similar listings on Asset Index and give you a
              price range in seconds. Free, and no sign-in needed.
            </p>
            <p className="mt-4 text-sm text-subtle">
              Not sure what to enter?{" "}
              <Link
                href={EXAMPLE}
                className="font-medium text-brand underline-offset-2 hover:underline"
              >
                See an example for a 1,200 sqft flat in Mirpur
              </Link>
            </p>
          </div>

          <form
            action="/valuation-tool"
            method="get"
            className="grid gap-3 rounded-2xl bg-surface p-5 shadow-lg"
          >
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="mb-1 text-sm font-medium">I want to</legend>
              {[
                { value: "sale", label: "Sell" },
                { value: "rent", label: "Rent out" },
              ].map((p) => (
                <label
                  key={p.value}
                  className="flex items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10"
                >
                  <input
                    type="radio"
                    name="purpose"
                    value={p.value}
                    defaultChecked={(q.purpose ?? "sale") === p.value}
                    required
                  />
                  {p.label}
                </label>
              ))}
            </fieldset>

            <label className="grid gap-1 text-sm font-medium">
              Property type
              <select
                name="type"
                defaultValue={q.type ?? "flat"}
                className={FIELD}
                required
              >
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-sm font-medium">
              Area
              <select
                name="location"
                defaultValue={q.location ?? ""}
                className={FIELD}
                required
              >
                <option value="" disabled>
                  Choose an area
                </option>
                {areas.map(([district, list]) => (
                  <optgroup key={district} label={district}>
                    {list.map((l) => (
                      <option key={l.slug} value={l.slug}>
                        {l.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
              <label className="grid gap-1 text-sm font-medium">
                Size
                <input
                  name="size"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="any"
                  placeholder="e.g. 1200"
                  defaultValue={q.size ?? ""}
                  className={FIELD}
                  required
                />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Unit
                <select
                  name="size_unit"
                  defaultValue={q.size_unit ?? "sqft"}
                  className={FIELD}
                >
                  {UNITS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button
              type="submit"
              className="mt-1 rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-on-brand"
            >
              Get my estimate
            </button>
          </form>
        </div>
      </section>

      {isComplete(q) && <Result valuation={valuation} />}

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-xl font-semibold">How the estimate works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "We find similar listings",
              body: "Same type and purpose, in your area. If your area has fewer than three, we look across the wider district.",
            },
            {
              title: "We compare price per size",
              body: "Every listing's asking price is turned into a price per sqft, so a 900 sqft flat and a 1,500 sqft flat can be compared fairly.",
            },
            {
              title: "We give you a range",
              body: "The middle half of those prices, applied to your size. Half of the similar listings ask less than the middle figure, half ask more.",
            },
          ].map((s, i) => (
            <li
              key={s.title}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <span className="text-sm font-semibold text-brand">
                Step {i + 1}
              </span>
              <h3 className="mt-1 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-subtle">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line bg-muted/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-2">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold">Good to know</h2>
            <div className="mt-4 grid gap-3">
              {[
                {
                  q: "Is this an official valuation?",
                  a: "No. It is a guide based on what sellers on Asset Index are asking, not a certified valuation. A bank loan, a court case or a sale deed may need a valuation from a licensed surveyor.",
                },
                {
                  q: "Why can the real price be different?",
                  a: "Asking prices are not final sale prices, and buyers often negotiate. Floor, facing, road width, building age, parking and paperwork can all move the price up or down.",
                },
                {
                  q: "Why did I get no estimate?",
                  a: "We only show a range when at least three similar listings exist. As more people list on Asset Index, more areas will have enough to compare.",
                },
                {
                  q: "Do I need to give my name or number?",
                  a: "No. The estimate is worked out from what you enter on this page. There is no sign-in and no contact form.",
                },
              ].map((f) => (
                <details
                  key={f.q}
                  className="rounded-xl border border-line bg-surface p-4"
                >
                  <summary className="cursor-pointer font-medium">
                    {f.q}
                  </summary>
                  <p className="mt-2 text-sm text-subtle">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
          <div className="min-w-0 self-start rounded-2xl bg-brand/10 p-6">
            <h2 className="text-xl font-semibold">
              Ready to sell or rent out?
            </h2>
            <p className="mt-2 text-sm text-subtle">
              Posting on Asset Index is free. Your listing is checked by our
              team before it goes live.
            </p>
            <Link
              href="/post-property"
              className="mt-4 inline-block rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-on-brand"
            >
              List your property
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-bold">Before you rely on an estimate</h2>
        <p className="mt-1 max-w-2xl text-sm text-subtle">
          This tool reads asking prices, not the papers or the building. Check
          these yourself, or with a lawyer or valuer, before you buy or lend.
        </p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [
              "Title and ownership",
              "Deed, khatian and mutation in the seller's name, with matching plot details.",
            ],
            [
              "Approvals",
              "An approved plan for a building, and no court case or mortgage on the land.",
            ],
            [
              "Access and boundaries",
              "Road access, and boundaries that match the papers on the ground.",
            ],
            [
              "Condition",
              "Structure, damp, water, gas and power, seen on a visit.",
            ],
          ].map(([t, b]) => (
            <li
              key={t}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <h3 className="font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-subtle">{b}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm">
          <Link
            href="/news/land-papers-checklist"
            className="font-semibold text-brand"
          >
            Read the land papers checklist
          </Link>{" "}
          ·{" "}
          <Link href="/home-loan" className="font-semibold text-brand">
            Work out a home loan instalment
          </Link>
        </p>
      </section>
    </>
  );
}

function placeName(v: Valuation) {
  const c = v.compared_in;
  if (c.slug === v.location.slug) return c.name;
  return c.type === "area" ? c.name : `${c.name} ${c.type}`;
}

function Result({ valuation: v }: { valuation: Valuation | null }) {
  return (
    <section id="result" className="mx-auto max-w-6xl scroll-mt-4 px-4 pt-10">
      {!v ? (
        <div className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold">
            We could not work out an estimate
          </h2>
          <p className="mt-2 text-sm text-subtle">
            Please check the size you entered and try again.
          </p>
        </div>
      ) : !v.enough_data || !v.estimate || !v.price_per_unit ? (
        <div className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold">
            Not enough similar listings yet
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-subtle">
            We found {v.comparables === 0 ? "no" : `only ${v.comparables}`}{" "}
            similar {v.comparables === 1 ? "listing" : "listings"} in{" "}
            {placeName(v)}, and we need at least three to give a fair range. Try
            a nearby area, or call us on{" "}
            <a href="tel:+8801971871496" className="font-medium text-brand">
              01971-871496
            </a>{" "}
            or{" "}
            <a href="tel:+8809697729498" className="font-medium text-brand">
              09697-729498
            </a>{" "}
            and we will help you think it through.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
          <p className="text-sm text-subtle">
            Estimated {v.purpose === "rent" ? "monthly rent" : "price"} for a{" "}
            {v.size.toLocaleString("en-IN")} {v.size_unit}{" "}
            {TYPES.find((t) => t.value === v.type)?.label.toLowerCase()} in{" "}
            {v.location.name}
          </p>
          <p className="mt-2 text-3xl font-bold sm:text-4xl">
            <span className="whitespace-nowrap">
              {formatBDT(v.estimate.low)}
            </span>{" "}
            –{" "}
            <span className="whitespace-nowrap">
              {formatBDT(v.estimate.high)}
            </span>
            {v.purpose === "rent" && (
              <span className="text-base font-normal text-subtle"> /month</span>
            )}
          </p>
          <p className="mt-2 text-subtle">
            Middle figure:{" "}
            <span className="font-semibold text-foreground">
              {formatBDT(v.estimate.mid)}
            </span>
          </p>
          <dl className="mt-6 grid gap-4 border-t border-line pt-6 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-subtle">Price per {v.size_unit}</dt>
              <dd className="mt-1 font-semibold">
                {formatBDT(v.price_per_unit.low)} –{" "}
                {formatBDT(v.price_per_unit.high)}
              </dd>
            </div>
            <div>
              <dt className="text-subtle">Compared with</dt>
              <dd className="mt-1 font-semibold">
                {v.comparables} similar listings in {placeName(v)}
              </dd>
            </div>
            <div>
              <dt className="text-subtle">See them</dt>
              <dd className="mt-1">
                <Link
                  href={`/search?vertical=property&purpose=${v.purpose}&type=${v.type}&location=${v.compared_in.slug}`}
                  className="font-semibold text-brand underline-offset-2 hover:underline"
                >
                  Browse similar listings
                </Link>
              </dd>
            </div>
          </dl>
          <p className="mt-6 text-xs text-subtle">
            A guide from asking prices on Asset Index, not a certified
            valuation. Final prices depend on the property itself and on
            negotiation.
          </p>
        </div>
      )}
    </section>
  );
}
