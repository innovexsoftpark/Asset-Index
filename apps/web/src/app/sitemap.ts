import type { MetadataRoute } from "next";
import { searchListings } from "@/lib/api";
import { AREA_GUIDES } from "@/lib/areaGuides";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

// Rebuilt every hour so new listings reach search engines quickly.
export const revalidate = 3600;

const PAGES: [string, number][] = [
  ["/", 1],
  ["/valuation-tool", 0.6],
  ["/home-loan", 0.6],
  ["/real-estate-solutions", 0.6],
  ["/news", 0.6],
  ["/advertise", 0.5],
  ["/cars", 0.8],
  ["/services", 0.5],
  ["/about", 0.5],
  ["/area-guides", 0.5],
  ["/privacy", 0.2],
  ["/terms", 0.2],
  ["/cookies", 0.2],
  ["/disclaimer", 0.2],
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = PAGES.map(([path, priority]) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: path === "/" ? "daily" : "weekly",
    priority,
  }));

  for (const g of GUIDES) {
    entries.push({ url: `${SITE_URL}/news/${g.slug}`, priority: 0.5 });
  }

  for (const a of AREA_GUIDES) {
    entries.push({ url: `${SITE_URL}/area-guides/${a.slug}`, priority: 0.6 });
  }

  // Published listings, newest first, up to 50 pages of results.
  for (let page = 1; page <= 50; page++) {
    const res = await searchListings({ page: String(page) });
    if (!res) break;
    for (const l of res.data) {
      entries.push({
        url: `${SITE_URL}/listing/${l.slug}`,
        lastModified: l.published_at ? new Date(l.published_at) : now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    if (page >= res.meta.last_page) break;
  }
  return entries;
}
