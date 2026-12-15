import type { Metadata } from "next";
import { CrmDashboard } from "@/components/CrmDashboard";

export const metadata: Metadata = {
  title: "Sales dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <CrmDashboard />;
}
