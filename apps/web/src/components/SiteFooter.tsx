import Image from "next/image";
import Link from "next/link";
import { NewsletterForm } from "@/components/NewsletterForm";
import { FOOTER_GUIDES, getAreaGuide } from "@/lib/areaGuides";

// Footer link columns. Every link points at a page that exists today.
const COLUMNS = [
  {
    title: "Property",
    links: [
      { href: "/search?vertical=property&purpose=sale", label: "Buy property" },
      {
        href: "/search?vertical=property&purpose=rent",
        label: "Rent property",
      },
      {
        href: "/search?vertical=property&purpose=sale&type=flat",
        label: "Flats for sale",
      },
      {
        href: "/search?vertical=property&purpose=sale&type=land",
        label: "Land and plots",
      },
      {
        href: "/search?vertical=property&type=commercial",
        label: "Commercial space",
      },
    ],
  },
  {
    title: "Cars",
    links: [
      { href: "/cars", label: "Cars for sale" },
      { href: "/post-property", label: "Sell your car" },
      { href: "/news/used-car-checklist", label: "Used car checklist" },
    ],
  },
  {
    title: "Tools and guides",
    links: [
      { href: "/valuation-tool", label: "Valuation Tool" },
      { href: "/home-loan", label: "Home loan calculator" },
      { href: "/real-estate-solutions", label: "Buy, sell and rent guide" },
      { href: "/news", label: "Buying and renting guides" },
    ],
  },
  {
    title: "Area guides",
    links: [
      ...FOOTER_GUIDES.map((slug) => ({
        href: `/area-guides/${slug}`,
        label: getAreaGuide(slug)?.name ?? slug,
      })),
      { href: "/area-guides", label: "All area guides" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/advertise", label: "Advertise with us" },
      { href: "/about#contact", label: "Contact us" },
    ],
  },
];

const SOCIAL = [
  {
    href: "https://wa.me/8801977179498",
    label: "WhatsApp",
    path: "M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zm8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.66a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.49-8.41z",
  },
  {
    href: "https://www.facebook.com/assetindexbd",
    label: "Facebook",
    path: "M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z",
  },
  {
    href: "https://www.linkedin.com/in/asset-index-6a4148453/",
    label: "LinkedIn",
    path: "M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z",
  },
  {
    href: "https://www.youtube.com/@assetindex-g6r",
    label: "YouTube",
    path: "M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z",
  },
  {
    href: "https://www.tiktok.com/@assetindex0",
    label: "TikTok",
    path: "M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
  },
];

// Small line icons for the contact list.
const ICON = {
  phone:
    "M2.25 6.75c0 8.28 6.72 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.37c0-.52-.35-.97-.85-1.09l-4.42-1.1a1.13 1.13 0 0 0-1.17.42l-.97 1.29a1.13 1.13 0 0 1-1.21.38 12.04 12.04 0 0 1-7.14-7.14 1.13 1.13 0 0 1 .38-1.21l1.29-.97c.36-.27.52-.73.42-1.17l-1.1-4.42a1.13 1.13 0 0 0-1.09-.85H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z",
  mail: "M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.24a2.25 2.25 0 0 1-1.07 1.92l-7.5 4.61a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.92v-.24",
  pin: "M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM19.5 10.5c0 7.14-7.5 11.25-7.5 11.25S4.5 17.64 4.5 10.5a7.5 7.5 0 1 1 15 0Z",
};

function LineIcon({ d }: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#7fd65f]"
    >
      <path d={d} />
    </svg>
  );
}

// The footer is one dark band in both light and dark mode, so its colours are
// set here directly rather than taken from the page theme.
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto bg-[#0b120e] text-[#b4c0b8]">
      {/* Call to action band */}
      <div className="border-b border-white/10 bg-[#102017]">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-lg font-semibold tracking-tight text-white md:text-xl">
              Selling or renting out a property or a car?
            </p>
            <p className="mt-1 text-sm">
              Talk to our team and we will help you reach buyers across Bangladesh.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/about#contact"
              className="inline-flex h-11 items-center rounded-lg border border-white/25 px-5 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
            >
              Talk to our team
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-14 pb-12">
        <div className="grid gap-12 lg:grid-cols-[1.25fr_2.75fr] lg:gap-16">
          <div className="max-w-sm">
            <Link
              href="/"
              aria-label="Asset Index home"
              className="inline-block rounded-xl bg-white p-2 shadow-sm"
            >
              <Image
                src="/logo-stacked.png"
                alt="Asset Index"
                width={463}
                height={480}
                className="h-20 w-auto"
              />
            </Link>
            <p className="mt-5 text-sm leading-6">
              Land, flats, houses, commercial space and cars across Bangladesh,
              in one place. Search for free, and post your own ad for free.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              <li className="flex gap-3">
                <LineIcon d={ICON.phone} />
                <span>
                  <a
                    href="tel:+8801971871496"
                    className="font-medium text-white hover:text-[#7fd65f]"
                  >
                    +880 1971-871496
                  </a>
                  <span className="block text-xs text-[#7d8a82]">Call us</span>
                </span>
              </li>
              <li className="flex gap-3">
                <LineIcon d={ICON.phone} />
                <span>
                  <a
                    href="tel:+8809697729498"
                    className="font-medium text-white hover:text-[#7fd65f]"
                  >
                    +880 9697-729498
                  </a>
                  <span className="block text-xs text-[#7d8a82]">Call us</span>
                </span>
              </li>
              <li className="flex gap-3">
                <LineIcon d={ICON.phone} />
                <span>
                  <a
                    href="https://wa.me/8801977179498"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-white hover:text-[#7fd65f]"
                  >
                    +880 1977-179498
                  </a>
                  <span className="block text-xs text-[#7d8a82]">WhatsApp</span>
                </span>
              </li>
              <li className="flex gap-3">
                <LineIcon d={ICON.mail} />
                <a
                  href="mailto:info.assetindex@gmail.com"
                  className="font-medium break-all text-white hover:text-[#7fd65f]"
                >
                  info.assetindex@gmail.com
                </a>
              </li>
              <li className="flex gap-3">
                <LineIcon d={ICON.pin} />
                <span>Serving buyers and sellers across Bangladesh</span>
              </li>
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 xl:grid-cols-5">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-sm font-semibold text-white">
                  {col.title}
                </h2>
                <ul className="mt-4 space-y-3 text-sm">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="transition-colors hover:text-white"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      </div>

      {/* Newsletter and social row */}
      <div className="border-t border-white/10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <NewsletterForm />
            <p className="mt-3 text-xs text-[#7d8a82]">
              We never share your email. Read our{" "}
              <Link href="/privacy" className="underline hover:text-white">
                privacy policy
              </Link>
              .
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white md:text-right">
              Follow Asset Index
            </h2>
            <ul className="mt-3 flex gap-2.5">
              {SOCIAL.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Asset Index on ${s.label} (opens in a new tab)`}
                    title={s.label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white transition hover:border-[#2c9420] hover:bg-[#2c9420]"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="h-[17px] w-[17px]"
                      fill="currentColor"
                    >
                      <path d={s.path} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 pt-6 pb-28 text-xs text-[#7d8a82] sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Asset Index. All rights reserved.</p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/privacy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/cookies" className="hover:text-white">
              Cookies
            </Link>
            <Link href="/disclaimer" className="hover:text-white">
              Disclaimer
            </Link>
            <span>English · Prices in BDT</span>
          </nav>
        </div>
      </div>
    </footer>
  );
}
