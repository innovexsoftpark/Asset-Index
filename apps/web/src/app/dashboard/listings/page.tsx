import type { Metadata } from "next";
import { ModerationPanel } from "@/components/ModerationPanel";

export const metadata: Metadata = {
  title: "Ads and users",
  robots: { index: false, follow: false },
};

export default function ModerationPage() {
  return <ModerationPanel />;
}
