import type { NextConfig } from "next";

// Security headers on every page. HSTS tells browsers to use HTTPS only;
// browsers ignore it on plain http, so it is safe in development.
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Allow quality 90 for owner photos that must look sharp (default is 75 only).
  images: { qualities: [75, 90] },
  compress: true,
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  // The price estimate page moved to /valuation-tool; keep old links working.
  async redirects() {
    return [
      { source: "/valuation", destination: "/valuation-tool", permanent: true },
    ];
  },
  // cacheComponents is left off for the MVP: pages fetch the API with time-based
  // revalidation (see src/lib/api.ts). Revisit when adding Suspense streaming.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
