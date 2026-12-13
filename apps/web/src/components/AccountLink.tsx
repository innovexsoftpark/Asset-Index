"use client";

import Link from "next/link";
import { useSession } from "@/lib/useSession";

/** "My account" when signed in, otherwise "Sign in". */
export function AccountLink() {
  const session = useSession();
  const signedIn = Boolean(session?.token);
  return (
    <Link
      href={signedIn ? "/account" : "/login"}
      className="hidden whitespace-nowrap px-2 py-2.5 text-sm font-semibold hover:text-brand sm:block"
    >
      {signedIn ? "My account" : "Sign in"}
    </Link>
  );
}
