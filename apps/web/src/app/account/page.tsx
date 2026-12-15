import type { Metadata } from "next";
import { AccountArea } from "@/components/AccountArea";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return <AccountArea />;
}
