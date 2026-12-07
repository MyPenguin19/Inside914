# Admin route planning verification — December 7, 2026

Adapted the supplied RoutePost route functionality into the existing campaign workspace under **Routes**. The public site, booking flow, campaign prices, and published household targets are unchanged.

## Included

- Authenticated five-digit ZIP lookup against the fixed USPS EDDM endpoint.
- Lazy-loaded Leaflet map with Inside914 colors and existing controls; mobile map/list switch.
- Route selection across multiple ZIP codes, residential/business counts, campaign target comparison, and CSV export.
- Persistent campaign-specific draft plans, optimistic revisions, safe save retries, and audit history.
- Archived, canceled, mailed, and completed campaigns are read-only.
- Unavailable data fails clearly. ZIP 10510 alone can fall back to the supplied November 23, 2026 snapshot, labeled with its date.
- No Stripe calls, customer emails, booking changes, postal submissions, or public campaign-quantity changes.

## Verification

- Typecheck and ESLint passed.
- 89 test files / 698 tests passed, including parser validation, ZIP isolation, stale lookups, admin authorization, save conflicts, CSV safety, and existing booking tests.
- Isolated local PostgreSQL regression passed: saves and clears, audit records, retry idempotence, stale revisions, malformed data, admin-only reads/writes, read-only archived campaigns, and unchanged campaign quantity.
- Supabase security advisor on the isolated local database: no issues found.
- Production build passed with local-only test credentials and outbound email/payment keys cleared.
- Chrome desktop and 390 × 844 mobile checks passed. Live USPS searches returned 12 routes for 10510 and 8 for 10601. Saved two Briarcliff routes, reloaded, selected a White Plains route by keyboard, and saved all three.
- The downloaded CSV contains 3 selected routes: 1,783 homes + 226 businesses = 2,009 addresses, with ZIP, route IDs, date and source preserved.
- Found and fixed a Leaflet canvas cleanup error during React development remounts by using SVG rendering. Fresh browser verification recorded no errors.

## Release

Apply `supabase/migrations/20261207194256_campaign_route_plans.sql` before deploying the application. It adds an admin-only draft-plan table and audited RPC; existing campaign, reservation, payment, and mailing data are untouched.

The owner explicitly approved applying the migration, pushing and deploying on December 7, 2026. The exact migration was applied to production as `20261207195958_campaign_route_plans`. Read-only verification confirmed RLS, admin-only reads, no direct authenticated writes, authenticated RPC execution with the internal admin guard, no anonymous or service-role RPC execution, and an empty plan table. No production test data was created. The application release follows this verified schema change.

The archived-campaign replacement fix was subsequently approved and applied. Southern Westchester is now open; see `production-migration-report.md`.

## Standalone tool update — December 7, 2026

At the owner’s request, route planning now lives at `/admin/routes`, linked separately in the admin menu. The campaign Routes tab, loader, target comparison and save action have been removed. The tool performs no database writes and requires no campaign. ZIP lookup, maps, selection across ZIP codes, address totals and CSV export remain available with the same design. Selections last for the current page; exporting keeps a CSV copy. The historical database migration/table remain intact.

Typecheck, lint and all 89 test files / 696 tests passed. Updated checks cover standalone use without a campaign or RPC write, lookup authorization, ZIP validation, stale responses, retained selections after lookup failure, CSV export, and warnings before leaving unexported selections.

The isolated production build passed. Its authenticated `/admin/routes` page rendered without console errors and showed the separate admin navigation link with no campaign selector, target or save step. Mobile layout was checked at 390 × 844. A development hot-reload error from the previous component interface did not reproduce in the fresh production build.
