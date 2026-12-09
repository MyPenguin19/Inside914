# Code review and cleanup — December 8, 2026

## Fixes

- **Admin mobile navigation:** a touch browser can blur the menu toggle without moving focus to the tapped link. The menu now stays open until that link activates; outside taps, keyboard focus exits, and Escape still close it. All nine admin destinations have regression coverage.
- **No-card booking boundary:** legacy saved-card actions now check the persisted payment flow before initializing Stripe or creating a customer. Manual-invoice bookings receive a useful return-to-booking message. Historical saved-card reservations keep their existing behavior.
- **Artwork hold extension:** duplicate clicks cannot consume multiple extensions; the button shows its pending state. Network failures are handled, database failures retain their actual meaning, and success text refers to the updated timer rather than promising a full 15 minutes when the campaign deadline limits the extension.
- **Historical admin alerts:** reservation and artwork alerts now check booking state even when the campaign is absent from the current dashboard. Canceled reservations and already-reviewed artwork stop appearing as outstanding tasks. Unknown and payment alerts remain visible; alert history is retained. Additional lookups are batched and use the authenticated admin session and existing row-level security.
- **Integration fixtures:** campaign, artwork, and catalog checks now isolate their own records instead of assuming the local database contains no browser-QA campaigns. Public-versus-draft visibility checks still include both fixture IDs.

## Removed unused code

Reference checks confirmed that the old static area-slug module, public availability wrapper, sent-email query, synthetic recent-activity builder, duplicate SEO contact constant, and unused launch-price constant had no application callers. These were removed with their obsolete test and documentation reference. The underlying availability query, current prices, current dashboard events, and historical payment paths remain.

## Verification

- 781 unit/component tests across 97 files passed.
- TypeScript, ESLint, and the optimized production build passed.
- 226 local database integration tests passed; three real-Stripe tests were deliberately skipped. Live Stripe and external email delivery were disabled throughout this run.
- Local browser checks reached all nine admin destinations at 390 × 844 and 1440 × 900 with no observed console errors.
- Independent reviews covered booking/artwork/payment boundaries and admin/directory behavior, followed by a review of the final application diff.

This was a broad code and workflow review with targeted regression tests, not a guarantee that every possible input, browser, or failure condition is defect-free. No production contact, payment, reservation, or directory records were changed by the review. No schema migration is required.

## Dependency audit follow-up

The production dependency audit reported **zero vulnerabilities**. The complete dependency tree reported 30 development-tool advisory nodes (13 high, 17 moderate, zero critical), including transitive Vercel CLI and lint dependencies. The suggested fixes include major tooling upgrades, so they were not mixed into this application bug-fix release.

These packages run in build/deployment tooling rather than the deployed request runtime. This review did not add untrusted archive or arbitrary-URL processing through them. That distinction reduces application exposure but does not resolve the advisories. Review Vercel CLI and lint dependency upgrades separately, including existing overrides, Node compatibility, lint output, and a preview deployment. Follow-up review target: December 15, 2026.
