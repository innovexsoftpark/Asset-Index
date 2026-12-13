import type { Metadata } from "next";
import { EditListing } from "@/components/EditListing";

export const metadata: Metadata = {
  title: "Edit your ad",
  robots: { index: false, follow: false },
};

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <EditListing slug={(await params).slug} />;
}
