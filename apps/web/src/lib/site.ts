export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

// Office address, as given by the owner (2026-12-16).
export const OFFICE_ADDRESS_PARTS = [
  "Florance Road",
  "Bashundhara R/A",
  "Dhaka-1229",
] as const;
export const OFFICE_ADDRESS = OFFICE_ADDRESS_PARTS.join(", ");

export const ORG = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#org`,
  name: "Asset Index",
  url: SITE_URL,
  logo: `${SITE_URL}/logo-stacked.png`,
  email: "info.assetindex@gmail.com",
  telephone: "+8801971871496",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Florance Road, Bashundhara R/A",
    addressLocality: "Dhaka",
    postalCode: "1229",
    addressCountry: "BD",
  },
  sameAs: [
    "https://www.facebook.com/assetindexbd",
    "https://www.linkedin.com/in/asset-index-6a4148453/",
    "https://www.youtube.com/@assetindex-g6r",
    "https://www.tiktok.com/@assetindex0",
  ],
};

export const WEBSITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Asset Index",
  url: SITE_URL,
  publisher: { "@id": `${SITE_URL}/#org` },
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};
