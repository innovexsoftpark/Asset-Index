import Image from "next/image";
import Link from "next/link";
import { MobileMenu } from "./MobileMenu";

const NAV = [
  { href: "/search?vertical=property&purpose=sale", label: "Buy" },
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
const MOBILE_NAV = [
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
            {NAV.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="whitespace-nowrap py-2 hover:text-brand"
                >
                  {l.label}
                </Link>
              </li>
            ))}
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
