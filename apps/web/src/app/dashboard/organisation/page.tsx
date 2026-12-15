import type { Metadata } from "next";
import { OrgAdmin } from "@/components/OrgAdmin";

export const metadata: Metadata = {
  title: "Branches, staff and roles",
  robots: { index: false, follow: false },
};

export default function OrganisationPage() {
  return <OrgAdmin />;
}
