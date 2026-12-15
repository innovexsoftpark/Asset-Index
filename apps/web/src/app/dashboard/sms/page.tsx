import type { Metadata } from "next";
import { SmsAdmin } from "@/components/sms/SmsAdmin";

export const metadata: Metadata = {
  title: "Bulk SMS",
  robots: { index: false, follow: false },
};

export default function SmsPage() {
  return <SmsAdmin />;
}
