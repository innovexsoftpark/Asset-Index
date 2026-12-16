import type { Metadata } from "next";
import { PostListingForm } from "@/components/PostListingForm";
import { getCarMakes, getLocations, groupAreas } from "@/lib/api";

export const metadata: Metadata = {
  title: "Post your property or car",
  description:
    "Sell or rent out a flat, house, plot or commercial space, or sell a car, anywhere in Bangladesh. Posting on Asset Index is free.",
};

const POINTS = [
  {
    title: "Free to post",
    body: "No fee to list a property or a car.",
  },
  {
    title: "Buyers reach you directly",
    body: "Calls and messages come to you, not to a middleman.",
  },
  {
    title: "Checked before it goes live",
    body: "Our team reviews every ad, so buyers trust what they see.",
  },
];

export default async function PostPropertyPage() {
  const [locations, makes] = await Promise.all([getLocations(), getCarMakes()]);

  return (
    <section className="bg-brand/10">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,40rem)] lg:items-start">
        <div className="min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wide text-brand">
            Post your property or car
          </span>
          <h1 className="mt-2 text-3xl font-bold text-balance sm:text-4xl">
            Sell or rent out your property, or sell your car
          </h1>
          <p className="mt-4 max-w-prose text-subtle">
            Three short steps: what it is, the details and price, then your
            account. It takes about five minutes.
          </p>
        </div>
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PostListingForm areas={groupAreas(locations)} makes={makes} />
        </div>
        <div className="min-w-0">
          <ul className="grid gap-4">
            {POINTS.map((p) => (
              <li key={p.title} className="rounded-xl bg-surface p-4">
                <p className="font-semibold">{p.title}</p>
                <p className="mt-1 text-sm text-subtle">{p.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-subtle">
            Need help posting? Call{" "}
            <a href="tel:+8801971871496" className="font-semibold text-brand">
              01971-871496
            </a>{" "}
            or{" "}
            <a href="tel:+8809697729498" className="font-semibold text-brand">
              09697-729498
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
