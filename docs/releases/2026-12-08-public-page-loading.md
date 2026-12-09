# Areas and Directory loading — December 8, 2026

The public Areas and Directory pages previously sent a partially prerendered shell before reading current data. Areas replaced a small skeleton with interactive cards, prices and a selection bar. Directory replaced a short loading sentence with its search form and results. Both transitions moved content after the page was already visible.

These pages now await their current server data before returning the page. Client navigation keeps the previous page visible until the destination is ready. The alternate/invitation area chooser uses the same behavior. The unused area skeleton was removed. Existing markup, styling, prices, booking actions and directory eligibility rules remain unchanged.

Cache Components and its dependent Partial Prefetching option are disabled so Next.js can deliver a complete fresh response without requiring a streamed fallback. No application code used `use cache`. The production build still prerenders the homepage, area guides, informational pages and policies. Private booking steps and the admin retain their own existing loading boundaries. Ordinary server/network latency still applies; this change removes the two-stage reveal rather than claiming zero latency or serving a stale inventory snapshot.

## Verification

- TypeScript, ESLint, optimized webpack production build and 786 unit/component tests across 98 files passed.
- Added regression coverage for delayed inventory, delayed directory eligibility, newly hidden listings, filtering and failed directory reads.
- Local browser checks at 1440 × 900 and 390 × 844 covered all four area selectors, front/back prices and dimensions, directory search/reset, and mobile Areas/Directory navigation. No console errors were observed.
- Read-only requests to the production build returned headings and data in the same stream chunk, with no Areas/Directory loading placeholder. Both responses use `private, no-cache, no-store`.
- The optimized build confirms the public static pages remain prerendered and Areas/Directory are rendered on demand.

No schema migration is needed. No contacts, payments, reservations, directory records or email state were changed by this fix.
