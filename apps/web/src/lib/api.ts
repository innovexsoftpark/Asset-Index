// Small client for the Asset Index Laravel API.
// The API base URL comes from NEXT_PUBLIC_API_URL (see .env.example).

export type Vertical = "property" | "car";
export type Purpose = "sale" | "rent";

export interface Location {
  id: number;
  name: string;
  slug: string;
  type: "division" | "district" | "area";
  parent_id?: number | null;
}

export interface PropertyDetails {
  type: "land" | "flat" | "house" | "commercial";
  size: number | null;
  size_unit: "sqft" | "katha" | "decimal" | "bigha" | null;
  bedrooms: number | null;
  bathrooms: number | null;
}

export interface CarDetails {
  car_make_id?: number;
  car_model_id?: number | null;
  make: string;
  model: string;
  year: number;
  mileage_km: number | null;
  fuel: string | null;
  transmission: string | null;
  condition: "new" | "reconditioned" | "used";
}

export interface Listing {
  id: number;
  slug: string;
  vertical: Vertical;
  purpose: Purpose;
  title: string;
  description: string;
  price: number;
  price_negotiable: boolean;
  location: Location | null;
  address: string | null;
  published_at: string | null;
  property: PropertyDetails | null;
  car: CarDetails | null;
  /** First (cover) photo, or null when the listing has no photos yet. */
  cover_url?: string | null;
  media?: ListingPhoto[];
  /** Only sent to the owner and to admins. */
  status?: ListingStatus;
  rejection_reason?: string | null;
  seller?: { name: string; email: string; phone: string | null };
  open_reports?: number;
}

export type ListingStatus =
  | "draft"
  | "pending"
  | "published"
  | "rejected"
  | "sold"
  | "expired";

export interface ListingPhoto {
  id: number;
  url: string;
  is_cover: boolean;
}

interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    // API not running (for example during a static build): show empty states.
    return null;
  }
}

export interface SearchParams {
  vertical?: Vertical;
  purpose?: Purpose;
  type?: string;
  location?: string;
  q?: string;
  min_price?: string;
  max_price?: string;
  page?: string;
}

export async function searchListings(params: SearchParams = {}) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== "") as [
      string,
      string,
    ][],
  ).toString();
  return get<Paginated<Listing>>(`/listings${qs ? `?${qs}` : ""}`);
}

export async function getListing(slug: string) {
  const res = await get<{ data: Listing }>(
    `/listings/${encodeURIComponent(slug)}`,
  );
  return res?.data ?? null;
}

export async function getLocations() {
  const res = await get<{ data: Location[] }>(`/locations`);
  return res?.data ?? [];
}

/** Areas grouped under their district, so a list reads Dhaka › Gulshan, Banani, … */
export function groupAreas(locations: Location[]): [string, Location[]][] {
  const byId = new Map(locations.map((l) => [l.id, l]));
  const groups = new Map<string, Location[]>();
  for (const l of locations) {
    if (l.type !== "area") continue;
    const district = l.parent_id
      ? (byId.get(l.parent_id)?.name ?? "Other")
      : "Other";
    groups.set(district, [...(groups.get(district) ?? []), l]);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export interface CarMake {
  id: number;
  name: string;
  slug: string;
  models: { id: number; name: string; slug: string }[];
}

export async function getCarMakes() {
  const res = await get<{ data: CarMake[] }>(`/car-makes`);
  return res?.data ?? [];
}

// Formats a BDT amount the way it is usually read in Bangladesh (lakh / crore).
export function formatBDT(amount: number): string {
  if (amount >= 10_000_000) return `৳ ${trim(amount / 10_000_000)} Crore`;
  if (amount >= 100_000) return `৳ ${trim(amount / 100_000)} Lakh`;
  return `৳ ${amount.toLocaleString("en-IN")}`;
}

function trim(n: number) {
  return Number(n.toFixed(2)).toString();
}

export interface ValuationQuery {
  purpose?: string;
  type?: string;
  location?: string;
  size?: string;
  size_unit?: string;
}

export interface Valuation {
  purpose: Purpose;
  type: PropertyDetails["type"];
  size: number;
  size_unit: NonNullable<PropertyDetails["size_unit"]>;
  location: { slug: string; name: string };
  compared_in: { slug: string; name: string; type: Location["type"] };
  comparables: number;
  enough_data: boolean;
  price_per_unit?: { low: number; mid: number; high: number };
  estimate?: { low: number; mid: number; high: number };
}

// Instant estimate from asking prices of similar listings. Null when the input is invalid or the API is down.
export async function getValuation(q: Required<ValuationQuery>) {
  const res = await get<{ data: Valuation }>(
    `/valuation?${new URLSearchParams(q).toString()}`,
  );
  return res?.data ?? null;
}
