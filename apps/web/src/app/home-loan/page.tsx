import type { Metadata } from "next";
import Link from "next/link";
import { EmiCalculator } from "@/components/EmiCalculator";
import { HomeLoanForm } from "@/components/HomeLoanForm";
import { getLocations, groupAreas } from "@/lib/api";

export const metadata: Metadata = {
  alternates: { canonical: "/home-loan" },
  title: "Home loan",
  description:
    "Work out your monthly instalment and ask for a free home loan consultation for a flat, house or plot in Bangladesh.",
};

const STEPS = [
  {
    title: "Tell us what you need",
    body: "Send the short form below. It takes a minute and costs nothing.",
  },
  {
    title: "Talk to an adviser",
    body: "We call you, look at your income and the property, and explain which kinds of loan fit.",
  },
  {
    title: "Apply with your bank",
    body: "You choose a lender and apply. We help you get the papers ready, and the bank makes the decision.",
  },
];

const FAQ = [
  {
    q: "How much can I borrow?",
    a: "Banks look mainly at your income and your other loans. Many ask that all your monthly instalments together stay well below half of your take-home pay. Each bank has its own rules, so treat any figure as a starting point.",
  },
  {
    q: "How much down payment do I need?",
    a: "Banks usually lend only part of the property's value and ask you to pay the rest yourself. The exact share depends on the bank, the property and current rules, so ask your lender for its number before you sign anything.",
  },
  {
    q: "Which papers will the bank ask for?",
    a: "Expect your NID, photos, proof of income (salary certificate and bank statements, or trade licence and tax returns for a business), and the property papers: deed, mutation, tax receipts and the approved plan. Your bank gives the final list.",
  },
  {
    q: "Fixed or variable rate?",
    a: "A fixed rate keeps the instalment the same for a set period. A variable rate can go up or down with the market. Ask how often the rate can change and what fees apply if you repay early.",
  },
  {
    q: "Can I get a loan if I work abroad?",
    a: "Some banks offer home loans to Bangladeshis working abroad, often with a family member in Bangladesh as co-applicant. Choose “Working abroad” in the form and we will tell you what to prepare.",
  },
  {
    q: "Is the EMI calculator exact?",
    a: "No. It uses the standard monthly instalment formula with the rate and term you type. Your bank's figure will include its own rate, fees and insurance.",
  },
];

export default async function HomeLoanPage() {
  const areas = groupAreas(await getLocations());

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-10 md:py-14">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">
            Home loan
          </p>
          <h1 className="max-w-2xl text-3xl font-bold text-balance md:text-4xl">
            Know your monthly instalment before you choose a home
          </h1>
          <p className="max-w-2xl text-subtle">
            Try the calculator, then ask us for a free call. We explain your
            options in plain words. The loan itself always comes from a bank.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="#consultation"
              className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand"
            >
              Get a free consultation
            </a>
            <a
              href="#calculator"
              className="rounded-lg border border-line px-5 py-2.5 text-sm font-semibold"
            >
              Calculate EMI
            </a>
          </div>
        </div>
      </section>

      <section
        id="calculator"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10"
      >
        <h2 className="mb-4 text-2xl font-bold">EMI calculator</h2>
        <EmiCalculator />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6">
        <h2 className="mb-4 text-2xl font-bold">How it works</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <span className="text-sm font-semibold text-brand">
                Step {i + 1}
              </span>
              <h3 className="mt-1 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-subtle">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section
        id="consultation"
        className="mx-auto max-w-3xl scroll-mt-20 px-4 py-10"
      >
        <h2 className="text-2xl font-bold">Free consultation</h2>
        <p className="mb-5 mt-1 text-sm text-subtle">
          Leave your number and we will call you. No fee and no obligation.
        </p>
        <HomeLoanForm areas={areas} />
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-14">
        <h2 className="mb-4 text-2xl font-bold">Questions people ask</h2>
        <div className="divide-y divide-line rounded-xl border border-line bg-surface">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-4">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-sm text-subtle">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-sm text-subtle">
          Still looking for the property?{" "}
          <Link
            href="/search?vertical=property&purpose=sale"
            className="font-semibold text-brand"
          >
            Browse homes for sale
          </Link>
          .
        </p>
      </section>
    </>
  );
}
