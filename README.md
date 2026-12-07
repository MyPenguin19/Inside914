# Inside914 repository guide

This repository runs the Inside914 advertising website, administrator workspace, reservation backend, and postcard exporter. It is one Next.js application, backed by Supabase, with Resend for transactional email. New reservations need no Stripe keys; the owner sends invoices separately in Stripe and records their status in admin.

This guide describes the current source, not a verification of deployed production configuration. Historical documents under `docs/` record earlier phases and may describe retired products.

## Current business model

- Four geographic areas: Central, Southern, Northern, and Eastern Westchester.
- The public selector includes a clickable county map and six largest municipalities per proposed area. Population rankings use the 2020 Census, not mailing reach. See `docs/frontend-area-guide.txt` for grouping definitions and sources.
- Each new campaign uses `square_v1`: ten paid positions, F1–F6 on the front and B1–B4 on the back, at $449 per front position and $399 per smaller back position.
- A customer selects up to four areas, chooses one position per area, and supplies artwork for each. Images can be copied between areas and then cropped independently.
- Business/contact information and a fixed business category are required before artwork. Each postcard accepts one business per category; there is no geographic exclusivity beyond that postcard.
- Checkout confirms without a card or automatic charge authorization. Each reservation snapshots its front/back price. The owner sends a separate Stripe invoice after the postcard has ten businesses.
- Campaigns fill independently. The tenth confirmation creates an admin alert. Staff record invoice references/links and sent/paid/refunded status; there is no automatic Stripe synchronization.
- Advertiser accounts, dashboards, recurring plans, and new double/full-side products are retired. Old account/dashboard URLs redirect to `/areas`. Historical database records and product readers remain for compatibility.
- Live collection remains disabled in source: `LIVE_COLLECTION_RELEASED = false`. The collection mode defaults to `disabled`.
- Current source uses policy `2026-12-07-invoice-1`. Historical saved-card prices and agreements remain unchanged. See [card-free workflow and rollout](docs/card-free-reservations.md).

## How a reservation moves through the system

1. `/areas` reads open, bookable campaigns. Draft, paused, expired, or unavailable campaigns cannot be booked merely by supplying their IDs.
2. `/book/multi` gathers areas and exact positions. `hold_invoice_cart` reuses atomic position holds and server pricing.
3. `/book/cart/details` validates the business/contact information and claims one canonical category across the selected postcards atomically.
4. `/book/artwork` and `/book/cart` manage each area's artwork using the existing upload, fit/crop, copy, and position-changing tools.
5. `/book/cart/payment` reviews prices and terms. `confirm_invoice_cart` validates ownership, category, contact, saved artwork, active inventory and accepted amounts before confirming atomically.
6. `reservation_acceptances` records the accepted version and amount. `manual_invoices` starts unbilled. No Stripe customer, SetupIntent, payment method or PaymentIntent is created.
7. The durable Resend outbox sends confirmation and a private reservation link. Retries cannot create duplicate confirmations. `/reservation` provides account-free access.
8. At ten confirmed businesses, an admin alert directs the owner to invoice tracking. Staff send invoices independently in Stripe and record sent/paid status.
9. Cancellation releases inventory. Sent invoices must be voided, and paid invoices recorded as refunded, before cancellation. Historical saved-card follow-up remains supported.

The single-booking routes remain because artwork editing and historical reservations still use parts of that flow. Removing every old-looking file would break these dependencies.

## Administrator workflow

Supabase Auth identifies the administrator. `lib/admin/auth.ts` additionally verifies membership in `public.admins`. Pages, actions, database policies, and RPCs enforce authorization; hiding navigation is not the security boundary.

| Area | Purpose |
| --- | --- |
| Campaigns | Create drafts, configure dates, inspect inventory, explicitly open/pause/close campaigns, and review readiness |
| Advertisers | Inspect reservation and business/contact details |
| Artwork Approval | Review customer artwork and request/record approval |
| Payments | Track manual invoices and historical saved-card reservations |
| Settings | Manage persistent house artwork and operational settings |
| Production/print routes | Preview and download front/back images, track proof and mailing evidence |
| Zones | Manage geographic areas without inventing delivery routes or confirmed household counts |

Opening requires an approved layout in both application code and the private database approval registry. Other guards validate dates, pricing, inventory, and campaign conflicts. Customer artwork approval, proof freshness, payment readiness, and mailing readiness are separate checks.

## Payment architecture and safety

New reservations use `lib/booking/invoice-cart.ts`, `lib/checkout/invoice-terms.ts`, and authenticated `admin_record_manual_invoice`. Only staff can record invoice status. Invoice links are restricted to Stripe hosts, and every change is audited. Payment records do not initiate Stripe writes.

The retained `lib/checkout/` saved-card code and `lib/payments/` collection subsystem support historical records and isolated tests. Their existing release gates remain in place.

Collection requires an allowed runtime, matching credential mode, account binding, webhook configuration, valid pricing, explicit administrator authorization, and database readiness. Live mode additionally requires the source release gate. Changing an environment variable alone cannot release live collection.

Charge creation/confirmation uses ledger identities and idempotency keys. Webhooks revalidate payment context and update the ledger. Failed payments can require a new method or 3-D Secure action through a private, expiring recovery link. Recovering one zone does not authorize charges for other zones.

The scheduled job retries emails, closes campaigns past their reservation deadline, and processes due saved-card removals. Card removal is a Stripe write in normal production operation; it was not called against Stripe during this audit. New checkout never initializes Stripe. Historical saved-card follow-up is attempted only where a saved method exists.

## Database and storage

Migrations in `supabase/migrations/` form an append-only history. Later migrations supersede older behavior. Never edit historical migrations or assume a production database is empty.

| Data | Responsibility |
| --- | --- |
| `zones`, `editions`, `slots` | Geographic areas, campaigns, physical paid positions |
| `bookings`, `booking_slots`, `reservation_carts` | Holds, reservations, inventory claims, grouped checkout |
| `booking_contacts`, `booking_artwork` | Customer details and private artwork metadata |
| `reservation_acceptances`, `manual_invoices` | Accepted prices/categories/terms and owner-recorded invoice status |
| `payment_consents`, `stripe_events`, `zone_charges` | Authorization evidence, processed events, collection ledger |
| `booking_access_tokens`, `email_outbox` | Private reservation access and durable email delivery |
| `admins`, `admin_events` | Administrator authorization and operation history |
| House-artwork and mailing-evidence records | Persistent branding, proof freshness, mailing evidence |
| `private.approved_layout_templates` | Database approval boundary for layouts |

Private storage holds artwork, house artwork, and mailing evidence. Short-lived signed URLs grant scoped access. Supabase service credentials stay in server-only modules. Public clients have limited views/RLS permissions; sensitive writes pass through authenticated services or guarded RPCs.

A historical naming trap: `editions.artwork_deadline` is used for the reservation deadline; `artwork_due_at` is the separate artwork deadline. Check the mapping before changing date logic.

## Postcard generation

`lib/print/layout-v2.json` defines the new geometry; `lib/print/layouts.ts` resolves immutable campaign layout keys. Historical V1 geometry stays in `amazingmail-layout.ts`. Browser previews and Sharp exports share contained-image fitting, preserving original uploads.

- File: 9.125 × 6.125 inches; trim: 9 × 6; live: 8.75 × 5.75.
- V2 paid inventory: six 2.78″ front squares and four 2.2925″ × 2.815″ back rectangles. Six front positions at $449 and four smaller back positions at $399, under the unchanged `square_v1` business model.
- House: 3.7375″ × 2.4825″, above the unchanged 3.925″ × 3.33″ postal exclusion with a 0.125″ gap.
- Output: 7300 × 4900 pixels at 800 DPI. Minimum source resolution for readiness: 300 effective DPI at its actual contained size.
- Existing V1 campaigns retain their 2.5″ square positions and original house geometry. Their reservations and layout keys are never migrated automatically.
- Existing normalized house images can be contained in either panel; missing/corrupt house artwork leaves a safe preview fallback. Artwork replacement still invalidates older final proofs.
- New V2 crops are optional and explicitly previewed/approved. Keeping the full image is the default, including square artwork in a portrait slot.

Reservation geometry approval is not printer or mailing-service approval. The supplied template URL `/1/` is actually the back; `/2/` is the front. A 9 × 6 finished card does not meet the usual EDDM Retail length/height thresholds; the selected product/service still requires printer confirmation. No indicia is invented.

See [the V2 audit, exact coordinates, preservation strategy and migration/rollback procedure](docs/postcard-layout-v2.txt). The additive migration must be audited and applied before deploying V2 source; production rollout is not performed by local verification.

## Code map

| Directory/file | Role |
| --- | --- |
| `src/app/` | Next.js pages, route handlers, server actions, global styles |
| `src/components/` | Existing design-system primitives and interactive booking/admin/artwork components |
| `src/lib/catalog/` | Four-area definitions and public campaign queries |
| `src/lib/booking/` | Product definitions, availability, holds, grouped checkout |
| `src/lib/artwork/` | File validation, upload authorization, crop rules |
| `src/lib/checkout/` | Card setup, reservation confirmation, cancellation, webhook handling |
| `src/lib/access/` | Account-free hashed reservation tokens |
| `src/lib/admin/` | Admin authorization, input validation, campaign/readiness logic |
| `src/lib/payments/` | Disabled-by-default collection and recovery |
| `src/lib/email/` | Email templates, Resend transport, outbox processing |
| `src/lib/print/` | Approved reservation geometry and image generation |
| `src/lib/supabase/` | Server/admin clients and database TypeScript types |
| `src/lib/dev/` | Explicitly local fake-card/test-reservation support |
| `src/lib/security/`, `src/proxy.ts` | Headers, session refresh, retired-route redirects |
| `supabase/migrations/` | Schema, RLS, triggers, RPC history |
| `tests/`, `tests/database/`, `e2e/` | Unit, SQL, integration, and browser verification |
| `scripts/` | Local verification, fixture tooling, database utilities |
| `next.config.ts`, `vercel.json` | Framework settings, headers, deployment integration and cron schedule |

## Public discovery metadata

Canonical marketing pages and published policies are registered in `src/lib/seo.ts`. Their sitemap `lastmod` values come from `src/lib/content-dates.ts`: update only the entries whose main content, links or structured data materially changed. Never replace these editorial dates with a request or deployment timestamp. The November 13, 2026 dates reflect the shared Organization address update on every public page.

The owner-supplied business address lives in `src/lib/support.ts` and is retained in Organization schema and llms.txt. At the owner's request, it is not displayed in the Contact or About page content. No external profile URLs have been verified; the homepage belongs in `url`, not `sameAs`. Add `sameAs` only when the owner supplies actual official external profiles.

`/robots.txt` declares `Content-Signal: search=yes, ai-train=no`. `/llms.txt` provides a public site guide; `/index.md` is the Markdown homepage. The homepage also returns Markdown for explicit, preferred `Accept: text/markdown` GET/HEAD requests. Browser requests retain HTML; negotiated Markdown uses `private, no-store` and `Vary: Accept`. The public branch in `src/proxy.ts` runs before administrator authentication. Do not broaden it to private routes. Public summaries share steps, FAQs, prices and release messaging with the HTML source in `src/lib/marketing-content.ts`.

Run `npm run test:seo -- http://localhost:3000` against a local build to verify HTML metadata, schema, links, dates, robots, llms.txt and Markdown negotiation. The explicit `--production` flag allows the same read-only audit only on `https://inside914.com`.

## Local verification

Use the existing isolated Supabase runtime. The wrapper locates that runtime's credentials, explicitly selects localhost, disables external Stripe/Resend credentials, and uses fake-card reservations. It does not migrate production or deploy.

```sh
node scripts/verify-local-mvp.mjs typecheck
node scripts/verify-local-mvp.mjs lint
node scripts/verify-local-mvp.mjs test
node scripts/verify-local-mvp.mjs test:integration
node scripts/verify-local-mvp.mjs test:e2e
node scripts/verify-local-mvp.mjs build
```

Run database and browser suites sequentially because they share local fixtures. Do not substitute production credentials. A local build still uses Next's production compilation mode; it is not a deployment. Keep `.env.local`, backups, exports, screenshots, logs, and credentials out of Git.

Fresh local seeding creates only the four zones, with household estimates unset. It creates no open campaigns or reservations; use the administrator workflow for current campaigns. The integration/browser suites separately install their historical catalog compatibility fixtures through a localhost-only setup. Those fixtures are not launch inventory or print approval. To verify migrations and seeding without resetting existing data, `python3 scripts/replay-local-migrations.py` uses a new local database and retains it for inspection.

Vercel Git deployment is currently disabled in the checked-in configuration for `main` and `revision/shared-postcard-mvp`. Deployment behavior outside this repository was not inspected in this audit.

## Known limits and follow-up work

- The audit uses local fixtures and mocks. It does not certify live credentials, production data, real card authentication, delivery, or printer acceptance.
- npm reported zero advisories for production dependencies on 2026-10-22. The complete development toolchain reported 35 affected package entries (1 critical, 26 high, 8 moderate), principally through Vercel CLI and lint tooling. The compatible-fix dry run proposed no changes. These need a separately validated tooling update; no forced downgrade or lockfile rewrite was performed.
- Content Security Policy remains report-only. Frame denial, MIME sniffing protection, and other configured headers are enforced, but CSP must be tested with actual provider origins before enforcement.
- Email retries use a new provider key and access link per attempt. A timeout after provider acceptance can produce duplicate mail or revoke a link already delivered. Reliable reconciliation/persisted delivery payloads remain follow-up work; do not describe email delivery as exactly-once.
- Old schema objects, product types, and legacy reservation readers intentionally remain for data compatibility. Removing them requires a separate migration/data-retention decision.
- Collection remains disabled. Production rollout, printer approval, and live collection approval are separate owner decisions.

### Front and back placement pricing

`editions.unit_price_cents` is the front price; `back_unit_price_cents` is the back price. Admin create/edit validates both. The server and `hold_slots` choose the tier from the stored slot side, never browser amounts. `hold_cart` calculates each area separately. New holds freeze both tier prices; changing sides before payment authorization updates the amount atomically with the slot claim. Once payment authorization starts, a different tier requires a new hold. Existing reservations and pre-release holds retain their agreed amounts. Collection continues to use the booking amount and matching consent; no live collection gate changes.
