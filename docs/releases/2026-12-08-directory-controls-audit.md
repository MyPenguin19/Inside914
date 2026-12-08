# Live directory controls and website audit — December 8, 2026

## Directory controls

Used only `Inside914 LIVE TEST 2026-12-08`, the opted-in company associated with canceled reservation `IN914-CCGBPM`. On desktop (1440 × 900), listed it manually, verified it appeared publicly alongside Inside Diagnostics, then hid it and verified it disappeared. Repeated the same add/remove cycle with the admin at 390 × 844. All four changes have explicit QA notes in the existing audit history.

Final state: the test profile is **Hidden**, `listing_enabled=false`, `listing_override=false`, with its original consent timestamp preserved. Its canceled reservation and unbilled invoice remain unchanged. No company or contact was deleted, no reservation was created, and no payment or email was sent during this audit.

Server-side comparisons verified all 34 original booking rows and all 11 original contact rows still match the pre-test records. Total rows remain 37 bookings, 13 contacts and one unbilled test invoice; contact and invoice update timestamps did not change. The existing Inside Diagnostics listing remains public. The four visibility audit events target only the test profile.

## Website checks

- All 18 canonical public pages passed the live GET-only SEO/link audit, including 1,146 internal links and assets, unique metadata, structured data, sitemap dates, robots rules, policy pages, Markdown negotiation, and expected redirects/404s.
- Checked public page layouts at mobile and desktop widths, including all area guides and policies. No horizontal overflow or public console errors were observed. The mobile menu, postcard flip, FAQ disclosure, directory search, empty search result and clear-filter behavior worked.
- All four areas expose ten available positions with $449 front and $399 back pricing and both ad sizes. Selecting B4 in all four areas calculated $1,596 and $0 due today. Stopped before creating any hold.
- Checked the admin dashboard, campaign list/detail/editor, advertisers, artwork, payments, business directory, advertising areas, settings and standalone route planner. Mobile list pages had no overflow. The route planner returned 12 routes for ZIP 10510 and remains independent of campaigns. Production campaign editing was read-only.
- The public directory add/remove result was verified after each real admin save. Existing contact and invoice data were checked after the final removal.
- Logged-out requests to admin home, directory, payments and route planner returned 307 redirects to the login page.

## Fixes

1. The admin attention panel kept showing reservation/artwork tasks after the booking was canceled or its artwork review was complete. It now uses already-loaded booking state to exclude those stale tasks from the panel while retaining every stored event. Unknown and payment alerts stay visible; pagination prevents a page of stale events from hiding older actionable alerts. A failed read never reports the owner as caught up.
2. Search and campaign filters reused HTML IDs across admin pages. Retained Next.js pages could cause repeated accessible labels after navigation. Field IDs are now scoped to the page; query parameters, appearance and behavior are unchanged.
3. Updated the read-only SEO audit to include the Directory page and its CollectionPage schema. Updated the category integration test to include the added Asbestos testing category.

No schema, design, contact, reservation or payment changes are part of these code fixes. No database migration is needed.

Validation: typecheck and lint pass, 736 unit/component tests pass, and all 67 integration tests across six suites pass against isolated local Supabase with live email and Stripe disabled. The live public audit passed. The filter-label regression failed before the fix; alert coverage includes cancellation, review completion, older alerts, and read failures.

The local default Turbopack build was blocked by the execution environment denying its compiler subprocess a listening port; this was not an application compilation error. The optimized production build passed using `npm run build -- --webpack` after allowing the existing Google Fonts downloads. Compiler configuration and the production build command remain unchanged.
