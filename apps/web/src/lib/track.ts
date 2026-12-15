// Conversion tracking. Sends an event to Google Analytics 4 (gtag) and the
// Meta Pixel (fbq) when either is loaded; both load only when their IDs are
// set (NEXT_PUBLIC_GA_ID, NEXT_PUBLIC_META_PIXEL_ID), so with no IDs this
// does nothing.

type Win = typeof window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
};

/** Lead kinds we count as conversions. */
export type Conversion =
  | "contact_lead"
  | "advertise_lead"
  | "listing_message"
  | "visit_request"
  | "home_loan_request"
  | "newsletter_signup";

export function trackConversion(kind: Conversion) {
  if (typeof window === "undefined") return;
  const w = window as Win;
  w.gtag?.("event", "generate_lead", { lead_type: kind });
  w.fbq?.("track", kind === "newsletter_signup" ? "Subscribe" : "Lead", {
    content_category: kind,
  });
}
