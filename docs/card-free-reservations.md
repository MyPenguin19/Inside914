# Card-free reservations

Owner request, December 7, 2026: preserve the design, position holds and artwork editor. New reservations choose positions, provide contact details and a fixed business category, save artwork, then confirm without Stripe. Front positions cost $449 and back positions $399. Existing reservation prices and payment agreements remain unchanged.

Category claims are transactional and unique per campaign. Pending holds may choose a category at the details step; confirmation requires that claim. Expiry and cancellation release it. A campaign with existing confirmed businesses whose categories have not been classified must be classified by an admin before accepting new reservations.

Confirmation records the accepted reservation terms, queues the existing Resend outbox once and creates an unpaid manual invoice record. Ten confirmed positions produce an admin alert. The owner sends an invoice in Stripe separately, records its link/reference and marks payment in Inside914. These entries are admin attestations, not Stripe-verified payments; no invoice, payment or card API is called.

Database changes are additive. Existing saved-card reservations retain their historical handling. New card-free reservations cannot enter automatic card collection. Remote migration and release follow local verification and review of the exact migration.

Verification covers category races, atomic multi-area booking, invalid/expired holds, missing artwork/contact/acceptance, retry idempotency, authorization, unchanged historical prices, manual invoice transitions, no Stripe configuration, email queuing and the public/admin browser flows.

## Verification (December 7, 2026)

- Typecheck, lint and production build pass with local Supabase and empty Stripe/Resend keys.
- Full unit suite: 675 checks passed; the final persistent-full-card alert regression and the other 19 admin metric checks also passed.
- Database integration suite: 214 passed; three provider-specific checks skipped without external provider keys.
- Customer/artwork/admin campaign browser coverage: nine checks passed. Public SEO, metadata, schema and responsive-page coverage passed, including the updated $449/$399 offers. The invoice admin browser check records an invoice as sent, reloads, marks it paid, reloads and verifies desktop/mobile presentation without creating a Stripe charge.
- No test reservations, invoices, charges or emails were created in production.

## Release notes

Apply `20261207180000_card_free_reservations.sql` before releasing the application. Its price update targets only nonarchived square campaigns in draft/open/closed states. It does not reprice existing bookings or replace accepted saved-card agreements. Existing payment integrations remain available for historical reservations; the new flow does not require Stripe keys.

The read-only production preflight found six confirmed historical reservations, four without a canonical category. Assign those four categories from each advertiser's admin page before taking new bookings on their postcards. The application deliberately blocks new category claims on an unclassified postcard rather than guessing those businesses' categories. The currently open, empty campaign can accept the new workflow immediately.

Admin Home derives a persistent full-card action from campaign state, so routine alerts cannot hide the invoice task. Invoice links/references are recorded manually; no link or status change sends an email or charges a card. Verify payment in Stripe before marking paid. Void a sent invoice or record a refund for a paid invoice before cancelling its reservation.

The owner authorized migration, merge, push and deployment on December 7, 2026. Production applied the reviewed migration as `20261207184105_card_free_reservations`. Existing booking prices, statuses, references and saved-card identifiers have the same before/after fingerprint across all 32 records. GitHub `main` is the release source; compare its commit with Vercel's production deployment for the current application release.

Production verification: the GET-only public audit passed for all 17 public pages and 1,017 link/asset references. Live browser checks confirmed front/back selection at $449/$399, the new booking steps, loaded admin payment tracking and configured email delivery. A leftover automatic-charge sentence in the area-selection summary was corrected without changing layout; the 18 related selection checks, lint and typecheck passed. No production hold or reservation was submitted. Full booking, confirmation-email queuing and invoice transitions were exercised against the local database.

Resend reports the sending domain verified and enabled; production records show successful delivery on December 7. Five older deliveries from November exhausted retries with `provider_http_403`; those historical records remain for owner review and were not resent or erased. No application error logs were reported during the initial live release checks.
