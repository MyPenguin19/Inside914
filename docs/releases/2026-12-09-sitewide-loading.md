# Sitewide loading follow-up — December 9, 2026

Admin and remaining booking pages now keep the current route visible during navigation and reveal the destination with its data ready. Removed page-level skeletons, the blank admin shell fallback, and unused loading components. Existing styles, forms, authorization, reservation rules and payment behavior are retained; private data remains request-scoped.

The route map starts downloading alongside the ZIP lookup. Its temporary container matches the finished map at mobile and desktop widths. Campaign artwork metadata checks run in batches of three, preserving order, limits and private-file checks. Reservation status reads run concurrently, and the legacy confirmation email retry runs after the response through Next.js `after`; the durable email outbox remains responsible for retries.

Validation before release:

- 790 unit tests across 99 files, including confirmation response/email isolation and bounded artwork lookup tests.
- Eight original-download integration tests against local Supabase, including byte identity, history and access restrictions.
- TypeScript and ESLint checks.
- Local mobile/desktop admin navigation, campaign tabs/edit form and route lookup/map; no horizontal overflow in checked screens.
- Local booking area/position selection, business details with directory opt-in, artwork screen, change-position screen and cart. Released only the new local test hold afterwards; no production reservation was created.

No database migration is required. Production builds use the project's configured Turbopack/Tailwind pipeline; Webpack is not a visual verification substitute for this configuration.
