import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Property guide: buying, selling and renting step by step",
  description:
    "Step-by-step guides to buying a flat or land, selling a property and renting a home in Bangladesh: budget, papers, price, payment and registration.",
  alternates: { canonical: "/real-estate-solutions" },
};

// General guidance written for Asset Index. It names the usual documents and
// steps in Bangladesh but quotes no fees, rates, tax amounts or time limits:
// those change, and the reader should confirm them with a lawyer, the
// sub-registrar's office or their bank. Asset Index has no legal team, so the
// text sends people to their own lawyer for paper checks.
type Step = {
  title: string;
  body: string;
  checklist?: string[];
  link?: { href: string; label: string };
};

type Guide = {
  id: "buy" | "sell" | "rent";
  tab: string;
  title: string;
  intro: string;
  steps: Step[];
};

const GUIDES: Guide[] = [
  {
    id: "buy",
    tab: "Buy",
    title: "How to buy a flat or land",
    intro:
      "From working out what you can spend to holding the registered deed. Do the checks in this order and you only pay once you know what you are paying for.",
    steps: [
      {
        title: "Set your budget and what matters most",
        body: "Count the whole cost, not only the asking price. Registration fees and government charges, new utility connections, furniture and repairs, and a monthly loan instalment if you borrow all come on top.",
        checklist: [
          "The areas you would live in, and the ones you would not.",
          "Ready now, close to handover, or still being built.",
          "Size, bedrooms, floor, facing and parking.",
          "How much you pay in cash and how much you borrow.",
        ],
        link: { href: "/home-loan", label: "Work out a monthly instalment" },
      },
      {
        title: "Shortlist and visit",
        body: "Visit more than one place, and go back at a different time of day. A quiet street at noon can be blocked at six in the evening.",
        checklist: [
          "Road access, traffic and noise.",
          "Water supply, gas line, lift, generator and security.",
          "Daylight and air in every room.",
          "Schools, hospitals and markets nearby.",
        ],
        link: { href: "/area-guides", label: "Read the area guides" },
      },
      {
        title: "Have the papers checked by a lawyer",
        body: "This is the step that protects your money most. Do not pay any large amount until a lawyer you chose has checked the papers and compared them with the land office records.",
        checklist: [
          "The seller's title deed (dolil) and the chain of earlier deeds.",
          "Mutation (namjari) in the seller's name and recent land tax (khajna) receipts.",
          "For land: the record of rights (khatian) and the plot boundaries.",
          "For a flat being built: the developer's agreement with the landowner and the approved building plan.",
          "Any power of attorney, and the identity of everyone who will sign.",
        ],
        link: {
          href: "/news/land-papers-checklist",
          label: "Land papers checklist",
        },
      },
      {
        title: "Check the price",
        body: "Compare the price per square foot, or per katha for land, with similar places nearby. Ask for the full price in writing, item by item.",
        checklist: [
          "Base price, and parking as a separate line.",
          "Utility connection and service charges.",
          "What is included and what costs extra.",
          "Whether the price is open to negotiation.",
        ],
        link: { href: "/valuation-tool", label: "Check asking prices in an area" },
      },
      {
        title: "Agree the terms and pay a token",
        body: "A token payment holds the property while the checks finish. Always get a signed receipt that names the property, the amount, the date and how the balance will be paid.",
      },
      {
        title: "Arrange the payment or a home loan",
        body: "You can pay from your own savings, in instalments to the owner or developer, with a bank loan, or a mix. If you borrow, compare banks on the interest rate, how much of the price they lend, the term and the fees.",
        link: { href: "/home-loan", label: "Home loan help" },
      },
      {
        title: "Register the sale and take possession",
        body: "The sale is complete when the sale deed is registered at the sub-registrar's office and the government fees are paid. After that:",
        checklist: [
          "Apply for mutation in your own name.",
          "Take the keys and check the property against what was agreed.",
          "Move the utility accounts into your name, or open new ones.",
          "Keep every receipt and the registered deed somewhere safe.",
        ],
      },
    ],
  },
  {
    id: "sell",
    tab: "Sell",
    title: "How to sell a flat or land",
    intro:
      "Buyers ask for papers and compare prices. Having both ready before you advertise makes the sale faster and keeps the buyer's questions short.",
    steps: [
      {
        title: "Get your papers in order",
        body: "Collect every document a buyer's lawyer will ask for, and fix any gap before you list. A missing mutation or an unpaid tax receipt can stop a sale late in the process.",
        checklist: [
          "Your title deed and the earlier deeds.",
          "Mutation in your name and up-to-date land tax receipts.",
          "Record of rights (khatian) for land.",
          "For a flat: the approved plan and the developer agreement, if you bought from a developer.",
          "Paid utility bills.",
        ],
      },
      {
        title: "Set a fair asking price",
        body: "Look at what similar places in your area are listed for, per square foot or per katha. Price too high and serious buyers do not call.",
        link: { href: "/valuation-tool", label: "Check asking prices in an area" },
      },
      {
        title: "Prepare the property",
        body: "Clean it, fix small faults, and take clear photos in daylight. Buyers judge a listing by its first photo.",
      },
      {
        title: "List it",
        body: "Post the property on Asset Index with the area, size, price and photos. Write what a buyer needs to know: floor, facing, parking and whether it is ready to move in.",
        link: { href: "/post-property", label: "Post your property" },
      },
      {
        title: "Show it and answer questions",
        body: "Keep the papers at hand when buyers visit. Share copies only, never the originals, and only once a buyer is serious.",
      },
      {
        title: "Take the token and agree the terms",
        body: "Give a signed receipt for any token you take, naming the property, the amount, the date and how the balance will be paid. Agree in writing on the price, the payment dates and the handover date.",
      },
      {
        title: "Register and hand over",
        body: "Sign the sale deed at the sub-registrar's office once the full price, or the agreed part of it, has been paid. Hand over the keys, the original papers and the utility accounts as agreed.",
      },
    ],
  },
  {
    id: "rent",
    tab: "Rent",
    title: "How to rent a home",
    intro:
      "For tenants looking for a flat or a house. Know what you can pay each month, see the place properly, and get the terms in writing before you move in.",
    steps: [
      {
        title: "Set your monthly budget",
        body: "Add the rent, the service charge and the utility bills together. Ask how many months of advance the owner wants, because that is paid before you move in.",
      },
      {
        title: "Search and shortlist",
        body: "Search by area and set your rent range. Shortlist places close to work, school or family.",
        link: {
          href: "/search?vertical=property&purpose=rent",
          label: "Browse homes for rent",
        },
      },
      {
        title: "Visit and check the place",
        body: "Open taps, switch on lights and fans, and look for damp on walls and ceilings.",
        checklist: [
          "Water pressure, the gas line and the electricity meter.",
          "Lift, generator and security for the building.",
          "Parking, if you need it.",
          "The rules of the building: guests, pets and moving hours.",
        ],
      },
      {
        title: "Agree the terms in writing",
        body: "Write down the rent, the advance, the service charge, who pays which bill, how much notice either side must give, and when the rent can go up. Both sides sign and keep a copy.",
        link: {
          href: "/news/renting-a-flat-checklist",
          label: "Renting a flat checklist",
        },
      },
      {
        title: "Pay the advance and get a receipt",
        body: "Get a signed receipt for the advance and for every rent payment after it.",
      },
      {
        title: "Move in and record the condition",
        body: "Take dated photos of every room on the day you move in. They settle any question about damage when you move out and ask for the advance back.",
      },
    ],
  },
];

const PHONE = "01971-871496";
const PHONE_2 = "09697-729498";
const WHATSAPP = "https://wa.me/8801977179498";

export default function PropertyGuidePage() {
  return (
    <>
      {/* Photo supplied by the owner, shown whole (it carries the logo), right under the header. */}
      <div className="w-full bg-surface">
        <Image
          src="/guide/hero.jpg"
          alt="A smiling couple holding the keys and deed of their new home with an Asset Index adviser"
          width={2000}
          height={1116}
          priority
          sizes="100vw"
          className="mx-auto h-auto w-full max-w-[1600px]"
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10">
        <nav aria-label="Breadcrumb" className="text-sm text-subtle">
          <ol className="flex flex-wrap gap-1.5">
            <li>
              <Link href="/" className="hover:text-brand">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-foreground">
              Property guide
            </li>
          </ol>
        </nav>

        <header className="mt-4 max-w-3xl">
          <h1 className="text-balance text-3xl font-bold tracking-tight md:text-4xl">
            Buying, selling and renting,{" "}
            <span className="text-brand">step by step</span>
          </h1>
          <p className="mt-3 text-lg text-subtle">
            The steps in the order they happen, the checks that protect your
            money, and where Asset Index can help along the way.
          </p>
        </header>

        {/* Jump to a guide */}
        <nav aria-label="Guides on this page" className="mt-8">
          <ul className="flex flex-wrap gap-2">
            {GUIDES.map((g) => (
              <li key={g.id}>
                <a
                  href={`#${g.id}`}
                  className="inline-flex rounded-full border border-line bg-surface px-5 py-2 text-sm font-semibold hover:border-brand hover:text-brand"
                >
                  {g.tab}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-10 grid gap-8">
          {GUIDES.map((g) => (
            <section
              key={g.id}
              id={g.id}
              aria-labelledby={`${g.id}-title`}
              className="scroll-mt-24 rounded-2xl border border-line bg-surface p-6 md:p-8"
            >
              <div className="max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                  {g.steps.length} steps
                </p>
                <h2
                  id={`${g.id}-title`}
                  className="mt-1 text-2xl font-semibold tracking-tight"
                >
                  {g.title}
                </h2>
                <p className="mt-3 text-subtle">{g.intro}</p>
              </div>

              <ol className="mt-8 grid gap-6">
                {g.steps.map((s, n) => (
                  <li key={s.title} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-on-brand">
                      {n + 1}
                    </span>
                    <div className="min-w-0 max-w-3xl pt-0.5">
                      <h3 className="font-semibold">{s.title}</h3>
                      <p className="mt-1.5 text-sm text-subtle">{s.body}</p>
                      {s.checklist && (
                        <ul className="mt-3 grid gap-2 text-sm">
                          {s.checklist.map((c) => (
                            <li key={c} className="flex gap-2.5">
                              <span
                                aria-hidden="true"
                                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand"
                              />
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {s.link && (
                        <Link
                          href={s.link.href}
                          className="mt-3 inline-block text-sm font-semibold text-brand hover:underline"
                        >
                          {s.link.label} →
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <p className="mt-6 max-w-3xl text-xs text-subtle">
          This guide is general information, not legal or financial advice.
          Fees, taxes and rules change; confirm them with a lawyer, the
          sub-registrar&apos;s office or your bank before you act.
        </p>

        <section
          aria-labelledby="help-title"
          className="mt-14 rounded-2xl bg-brand/10 p-6 md:p-8"
        >
          <h2 id="help-title" className="text-xl font-semibold">
            Stuck on a step?
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-subtle">
            Call or message our team. We can help you find listings, compare
            prices and book visits. For checking papers, we suggest using your
            own lawyer.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href="tel:+8801971871496"
              className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90"
            >
              Call {PHONE}
            </a>
            <a
              href="tel:+8809697729498"
              className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90"
            >
              Call {PHONE_2}
            </a>
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center rounded-lg border border-brand px-4 text-sm font-semibold text-brand hover:bg-brand hover:text-on-brand"
            >
              WhatsApp us
            </a>
          </div>
        </section>

        <section aria-labelledby="next-title" className="mt-14">
          <h2 id="next-title" className="text-2xl font-semibold tracking-tight">
            Ready for the next step?
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                href: "/search?vertical=property",
                title: "Find a property",
                text: "Flats, houses, land and commercial space.",
              },
              {
                href: "/post-property",
                title: "Post your property",
                text: "List it for sale or rent.",
              },
              {
                href: "/home-loan",
                title: "Home loan help",
                text: "Instalment calculator and banks.",
              },
              {
                href: "/news",
                title: "More guides",
                text: "Land papers, land units, renting and used cars.",
              },
            ].map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="rounded-xl border border-line bg-surface p-5 hover:border-brand"
              >
                <span className="font-semibold">{c.title}</span>
                <span className="mt-1 block text-sm text-subtle">{c.text}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
