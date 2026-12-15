"use client";

import Link from "next/link";
import { useRef } from "react";

export type NavLink = {
  href: string;
  label: string;
  children?: { href: string; label: string }[];
};

// Phone menu. Built on <details> so it opens even before the page's script
// loads; tapping a link closes it again.
export function MobileMenu({
  links,
}: {
  links: NavLink[];
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const close = () => ref.current?.removeAttribute("open");

  return (
    <details ref={ref} className="group lg:hidden">
      <summary
        aria-label="Menu"
        className="flex size-11 cursor-pointer list-none items-center justify-center rounded-lg border border-line [&::-webkit-details-marker]:hidden"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path className="group-open:hidden" d="M4 7h16M4 12h16M4 17h16" />
          <path className="hidden group-open:block" d="M6 6l12 12M18 6L6 18" />
        </svg>
      </summary>
      <nav className="absolute inset-x-0 top-full z-20 border-b border-line bg-surface shadow-lg">
        <ul className="mx-auto grid max-w-6xl divide-y divide-line px-4 py-1">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={close}
                className="block py-3.5 text-base font-medium hover:text-brand"
              >
                {l.label}
              </Link>
              {l.children && (
                <ul className="-mt-1 mb-2 grid border-l-2 border-line pl-4">
                  {l.children.map((c) => (
                    <li key={c.href}>
                      <Link
                        href={c.href}
                        onClick={close}
                        className="block py-2 text-[15px] text-subtle hover:text-brand"
                      >
                        {c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
