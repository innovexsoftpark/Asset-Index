import type { Metadata } from "next";
import { MarketingAdmin } from "@/components/marketing/MarketingAdmin";

export const metadata: Metadata = {
  title: "Marketing and contacts",
  robots: { index: false, follow: false },
};

export default function MarketingPage() {
  return <MarketingAdmin />;
}
