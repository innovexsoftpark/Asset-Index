import Image from "next/image";
import Link from "next/link";
import { MobileMenu, type NavLink } from "./MobileMenu";

// Sub menu under "Buy". Same five searches as the footer's Property column.
const BUY_MENU = [
  { href: "/search?vertical=property&purpose=sale", label: "Buy property" },
  { href: "/search?vertical=property&purpose=rent", label: "Rent property" },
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
];

const NAV: NavLink[] = [
  {
    href: "/search?vertical=property&purpose=sale",
    label: "Buy",
    children: BUY_MENU,
  },
  { href: "/search?vertical=property&purpose=rent", label: "Rent" },
  { href: "/search?vertical=property&type=commercial", label: "Commercial" },
  { href: "/search?vertical=car", label: "Cars" },
  { href: "/home-loan", label: "Home loan" },
  { href: "/services", label: "Services" },
  { href: "/advertise", label: "Advertise" },
  { href: "/news", label: "Property guide" },
  { href: "/about", label: "About us" },
  { href: "/about#contact", label: "Contact" },
];

// The phone menu has room for the pages the desktop bar leaves out.
const MOBILE_NAV: NavLink[] = [
  ...NAV,
  { href: "/valuation", label: "Price check" },
  { href: "/login", label: "Sign in" },
  { href: "/register", label: "Register" },
];

export function SiteHeader() {
  return (
    <header className="relative border-b border-line bg-surface">
      <div className="mx-auto flex h-28 max-w-6xl items-center justify-between gap-4 px-4 lg:h-36">
        <Link href="/" className="flex shrink-0 items-center">
          <Image
            src="/logo-stacked.png"
            alt="Asset Index home"
            width={463}
            height={480}
            priority
            className="h-24 w-auto rounded-md lg:h-30"
          />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-3 text-[13px] font-medium xl:gap-5 xl:text-[15px]">
            {NAV.map((l) =>
              l.children ? (
                // Opens on hover and on keyboard focus; the parent link
                // still goes to the full "Buy" search.
                <li key={l.href} className="group relative">
                  <Link
                    href={l.href}
                    aria-haspopup="true"
                    className="flex items-center gap-1 whitespace-nowrap py-2 hover:text-brand group-hover:text-brand"
                  >
                    {l.label}
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="transition-transform group-focus-within:rotate-180 group-hover:rotate-180"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </Link>
                  <div className="invisible absolute left-0 top-full z-30 pt-2 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <ul className="w-56 overflow-hidden rounded-xl border border-line bg-surface py-1.5 text-sm shadow-lg">
                      {l.children.map((c) => (
                        <li key={c.href}>
                          <Link
                            href={c.href}
                            className="block px-4 py-2.5 hover:bg-muted hover:text-brand focus-visible:bg-muted"
                          >
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ) : (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="whitespace-nowrap py-2 hover:text-brand"
                  >
                    {l.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden whitespace-nowrap px-2 py-2.5 text-sm font-semibold hover:text-brand sm:block"
          >
            Sign in
          </Link>
          <Link
            href="/post-property"
            className="whitespace-nowrap rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand"
          >
            Post property
          </Link>
          <MobileMenu links={MOBILE_NAV} />
        </div>
      </div>
    </header>
  );
}
