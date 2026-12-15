import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { EmiCalculator } from "@/components/EmiCalculator";
import { HomeLoanBanks } from "@/components/HomeLoanBanks";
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

const KINDS = [
  {
    title: "Buying a ready flat",
    body: "The most common home loan: the bank pays the seller, and you repay the bank every month.",
  },
  {
    title: "Buying a flat still being built",
    body: "The bank usually pays the developer in stages as the building goes up.",
  },
  {
    title: "Buying land or a plot",
    body: "Some banks lend for a plot, often on stricter terms than for a flat.",
  },
  {
    title: "Building on your own land",
    body: "Money released in parts as the work progresses, checked against the approved plan.",
  },
  {
    title: "Repairs or an extension",
    body: "A smaller loan to renovate, add a floor or finish a home you already own.",
  },
  {
    title: "Moving your loan to another bank",
    body: "Often called a takeover: a new bank pays off your old loan, usually for better terms.",
  },
];

const CHECKS = [
  "Your age, and how many years are left until you retire",
  "Your income, and how long you have had it",
  "Loan instalments you already pay each month",
  "Your bank statements and tax records",
  "Clean papers for the property: deed, mutation, tax receipts and approved plan",
  "How much you can pay yourself as the down payment",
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
      {/* Photo supplied by the owner, shown right under the header. */}
      <div className="relative aspect-[4/3] w-full bg-surface sm:aspect-[16/8] lg:aspect-[16/6] lg:max-h-[560px]">
        <Image
          src="/home-loan/hero.jpg"
          alt="A newly married couple smiling outside their family home"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[45%_40%]"
        />
      </div>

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
            <a
              href="#banks"
              className="rounded-lg border border-line px-5 py-2.5 text-sm font-semibold"
            >
              See banks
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

      <section
        id="banks"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-6"
      >
        <h2 className="text-2xl font-bold">Banks that offer home loans</h2>
        <p className="mb-5 mt-1 max-w-3xl text-sm text-subtle">
          These banks offer home loans in Bangladesh. Rates, terms and the
          maximum term change often and depend on you and the property, so we
          do not list numbers here. Ask us and we will help you compare current
          offers. Asset Index is not a bank and does not lend money.
        </p>
        <HomeLoanBanks />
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

      <section className="mx-auto max-w-6xl px-4 py-6">
        <h2 className="mb-4 text-2xl font-bold">Kinds of home loan</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {KINDS.map((k) => (
            <li
              key={k.title}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <h3 className="font-semibold">{k.title}</h3>
              <p className="mt-1 text-sm text-subtle">{k.body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-subtle">
          Not every bank offers every kind. Ask which ones fit your plan.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6">
        <h2 className="mb-4 text-2xl font-bold">What banks usually look at</h2>
        <ul className="grid gap-2 rounded-xl border border-line bg-surface p-5 text-sm sm:grid-cols-2">
          {CHECKS.map((c) => (
            <li key={c} className="flex gap-2">
              <span aria-hidden="true" className="font-bold text-brand">
                ✓
              </span>
              {c}
            </li>
          ))}
        </ul>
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
