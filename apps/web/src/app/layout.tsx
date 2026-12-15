import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { JsonLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { ORG, SITE_URL, WEBSITE } from "@/lib/site";
import "./globals.css";

// Plus Jakarta Sans (owner's choice 2026-12-08, over Manrope, DM Sans and
// Geist). Self-hosted at build time by next/font, so no request goes to Google.
const siteFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-site",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Asset Index: buy, sell and rent property and cars in Bangladesh",
    template: "%s | Asset Index",
  },
  description:
    "Find land, flats, houses, commercial space and cars for sale or rent across Bangladesh.",
  openGraph: {
    siteName: "Asset Index",
    type: "website",
    locale: "en_BD",
    images: [{ url: "/logo-stacked.png", width: 463, height: 480 }],
  },
  // Paste the code Google Search Console gives you into this variable.
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#237a18",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${siteFont.variable}`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-brand px-4 py-2 font-semibold text-on-brand focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <WhatsAppButton />
        <JsonLd data={ORG} />
        <JsonLd data={WEBSITE} />
        <Analytics />
      </body>
    </html>
  );
}
