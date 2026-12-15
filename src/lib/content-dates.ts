import type { PUBLIC_INDEXABLE_PATHS } from "./seo";

// Editorial dates, never the build or request clock. The 2026-11-13 release adds
// the owner-supplied Organization address to every public page's structured data.
// Update only affected entries when their content, links or schema materially change.
export const PUBLIC_PAGE_LAST_MODIFIED = {
  "/directory": "2026-12-07",
  "/": "2026-12-15",
  "/how-it-works": "2026-12-15",
  "/areas": "2026-12-07",
  "/areas/central-westchester": "2026-12-15",
  "/areas/southern-westchester": "2026-12-15",
  "/areas/northern-westchester": "2026-12-15",
  "/areas/eastern-westchester": "2026-12-15",
  "/pricing": "2026-12-15",
  "/our-postcard": "2026-12-15",
  "/faq": "2026-12-07",
  "/contact": "2026-11-13",
  "/about": "2026-12-15",
  "/legal/terms": "2026-12-15",
  "/legal/reservation-policy": "2026-12-15",
  "/legal/payment-authorization": "2026-12-15",
  "/legal/cancellation-policy": "2026-12-15",
  "/legal/privacy": "2026-12-15",
} satisfies Record<(typeof PUBLIC_INDEXABLE_PATHS)[number], string>;
