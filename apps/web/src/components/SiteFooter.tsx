import Image from "next/image";
import Link from "next/link";
import { NewsletterForm } from "@/components/NewsletterForm";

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
      { href: "/search?vertical=car", label: "Cars for sale" },
      { href: "/post-property", label: "Sell your car" },
      { href: "/news/used-car-checklist", label: "Used car checklist" },
    ],
  },
  {
    title: "Tools and guides",
    links: [
      { href: "/valuation", label: "Price check" },
      { href: "/home-loan", label: "Home loan calculator" },
      { href: "/news", label: "Buying and renting guides" },
      { href: "/post-property", label: "Post a free ad" },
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
    color: "bg-[#1DA851]",
    path: "M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35zM12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zm8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.31-1.66a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.49-8.41z",
  },
  {
    href: "https://www.facebook.com/assetindexbd",
    label: "Facebook",
    color: "bg-[#1877F2]",
    path: "M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z",
  },
  {
    href: "https://www.linkedin.com/in/asset-index-6a4148453/",
    label: "LinkedIn",
    color: "bg-[#0A66C2]",
    path: "M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z",
  },
  {
    href: "https://www.youtube.com/@assetindex-g6r",
    label: "YouTube",
    color: "bg-[#FF0000]",
    path: "M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z",
  },
];

// The footer is one dark band in both light and dark mode, so its colours are
// set here directly rather than taken from the page theme.
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto bg-[#0e1712] text-[#c9d3cc]">
      <div className="h-1 bg-[#237a18]" />
      <div className="mx-auto max-w-6xl px-4 pt-14 pb-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_repeat(4,1fr)] lg:gap-8">
          <div className="max-w-sm">
            <Link
              href="/"
              aria-label="Asset Index home"
              className="inline-block rounded-xl bg-white p-2"
            >
              <Image
                src="/logo-stacked.png"
                alt="Asset Index"
                width={463}
                height={480}
                className="h-24 w-auto"
              />
            </Link>
            <p className="mt-5 text-sm leading-6">
              Land, flats, houses, commercial space and cars across Bangladesh,
              in one place. Search for free, and post your own ad for free.
            </p>
            <ul className="mt-6 space-y-2 text-sm">
              <li>
                <span className="text-[#8a978f]">Call </span>
                <a
                  href="tel:+8801971871496"
                  className="font-medium text-white hover:text-[#7fd65f]"
                >
                  01971-871496
                </a>
              </li>
              <li>
                <span className="text-[#8a978f]">WhatsApp </span>
                <a
                  href="https://wa.me/8801977179498"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-white hover:text-[#7fd65f]"
                >
                  01977-179498
                </a>
              </li>
              <li>
                <span className="text-[#8a978f]">Email </span>
                <a
                  href="mailto:info.assetindex@gmail.com"
                  className="font-medium break-all text-white hover:text-[#7fd65f]"
                >
                  info.assetindex@gmail.com
                </a>
              </li>
            </ul>
            <h2 className="mt-8 text-xs font-semibold tracking-[0.12em] text-white uppercase">
              Follow us
            </h2>
            <ul className="mt-3 grid max-w-xs grid-cols-2 gap-2">
              {SOCIAL.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Asset Index on ${s.label} (opens in a new tab)`}
                    className={`flex h-10 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold text-white transition hover:brightness-110 ${s.color}`}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="h-[18px] w-[18px]"
                      fill="currentColor"
                    >
                      <path d={s.path} />
                    </svg>
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-4">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-xs font-semibold tracking-[0.12em] text-white uppercase">
                  {col.title}
                </h2>
                <ul className="mt-4 space-y-3 text-sm">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="transition-colors hover:text-[#7fd65f]"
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

      <div className="border-t border-white/10">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-[1fr_auto] md:items-end">
          <NewsletterForm />
          <p className="text-xs text-[#8a978f]">
            We never share your email. Read our{" "}
            <Link href="/privacy" className="underline hover:text-[#7fd65f]">
              privacy policy
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 pt-6 pb-24 text-xs text-[#8a978f] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} Asset Index. All rights reserved. ·{" "}
            <Link href="/privacy" className="hover:text-[#7fd65f]">
              Privacy
            </Link>
          </p>
          <p>Built and run by Innovex Softpark, Bangladesh.</p>
        </div>
      </div>
    </footer>
  );
}
