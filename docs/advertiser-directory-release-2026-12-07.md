# Advertiser directory and booking clarity — December 7, 2026

Status: implemented and verified locally. The owner approved migration, merge, push and deployment on December 7, 2026. Both production database migrations are now applied and verified; application deployment follows this release commit. No production reservations, payment statuses, mailing records or emails were created or modified during this work.

## Public directory and booking

- `/directory` uses the existing Inside914 header, footer, typography, controls and cards. Search by business/service, fixed category and advertising area. Filters work as ordinary GET forms, and listings are server rendered with pagination.
- Booking contact details include an optional, initially unchecked directory consent box. Consent is saved atomically alongside the existing category/contact transaction, without changing inventory, pricing, artwork or confirmation rules.
- Public listing requires an opted-in, enabled company with at least one real launch-price reservation that is confirmed, manually marked paid, and attached to a mailed or completed campaign. No test, pending, canceled, released, unpaid or unmailed reservation can qualify.
- A confirmed reservation alone creates a private company record. Public listing never precedes payment and mailing. Completed advertisers remain eligible without an expiry date; refunds/cancellation/status corrections remove eligibility unless another completed campaign still qualifies them.
- Public data contains only business name, directory description, website, category and the areas in which the company advertised. Contact names, email addresses, phone numbers, reservation IDs and invoice references remain private.
- Per the owner's explicit requirement, every company website/referral link uses the shared `DirectoryWebsiteLink` component with fixed `rel="noopener"`: standard followable links, with no `nofollow`, `sponsored` or `ugc` attribute. `noopener` protects the newly opened tab. The copy makes no promise of backlinks, website promotion or search-ranking improvement. Component tests cover normal/referral links and unsafe URLs.
- Homepage/footer links, FAQ, unique SEO metadata, CollectionPage/ItemList structured data, sitemap and llms.txt discovery include the directory. The privacy page explains directory consent and removal without rewriting historical accepted agreements.

## Admin

- `/admin/directory` has Preferred businesses, Awaiting campaign and Inactive history views, with search/category filtering and private contact details.
- Company identity is grouped by normalized business name and contact email across reservations. Existing admin-edited public metadata is preserved when a business books again.
- Admins can edit the public business name, category, description and website/referral URL; record consent; and hide/restore eligible listings. Adding back a listing never bypasses actual payment/mailing eligibility. New companies originate from genuine confirmed bookings, not invented advertisers.
- Reservation links and contact records are retained when a listing is hidden or loses eligibility. Every admin change requires a note and writes an audit event.
- Authenticated admin authorization and RLS protect private data. Anonymous users get only the deliberately limited public read projection. Neither anonymous nor ordinary signed-in users can edit companies or read the admin RPC.
- Route planning remains completely separate from campaigns.

## Booking audit and ad sizes

- Production read-only database and browser checks verified all four January 2027 areas are open: Central, Southern, Northern and Eastern. Front prices are $449; back prices are $399. The current layout has six front spaces at 2.78″ × 2.78″ and four back spaces at 2.2925″ × 2.815″ (width × height).
- Live desktop (1440px) and mobile (390px) public selection across all four areas calculated $1,696 for a two-front/two-back selection, with $0 today and no credit card required. No test hold or reservation was created in production. A preexisting user hold was left untouched.
- Authenticated live admin dashboard, Southern campaign details/editor, payments and standalone route planner loaded correctly at desktop/mobile widths. Open campaign area/layout locks behaved correctly. No captured browser errors or horizontal overflow.
- Added per-ad dimensions to homepage/pricing, Our Postcard, the sample flip caption, actual position selectors and held-position summaries. Dimension labels for real campaigns derive from their actual slot geometry, including older layouts.
- Updated front-page copy to follow the actual sequence: areas/spots → contact/category → upload/edit artwork → confirm without a card → invoice after ten confirmed businesses. Prices and design remain unchanged.

## Verification

- 719 unit tests across 91 files passed after the followable-link update, including seven new rendered website-link cases. TypeScript and ESLint also passed again after this update.
- 14 local integration tests passed (directory and invoice reservations): optional/revocable consent, required paid+mailed state, no-consent exclusion, public field privacy, admin hide/restore and audited edits, refund/cancellation, persistence after completion, grouping repeat advertisers, preserving admin edits, excluding test reservations, RLS and RPC authorization, URL validation, and existing no-card/category/email/outbox/full-card behavior.
- TypeScript, ESLint, `git diff --check` and the production build passed, including a fresh production build of the final followable-link version before release. The link/copy-only update did not require database changes or another integration run. No Stripe or Resend credentials were used for local verification.
- Browser checks on localhost verified public category/area filtering, empty state, website links, mobile/desktop layout, admin private lists, actual hide/restore actions, referral-link edits and contact-form opt-in through the server action into the unchanged artwork screen. The later owner-requested followable-link change is covered by rendered component tests.
- Found and corrected stale checkbox state after Back navigation: saving invalidates the details page, and the checkbox remounts when its persisted preference changes. Both opt-out and opt-in round trips were verified in the browser; the remount regression is covered by a component test.
- Synthetic public-preview companies/campaigns were removed from the local database after checks. The local browser-test hold was released. Existing live records were untouched.
- Live mobile verification of the first release found that a previously selected category stayed visible after switching admin status tabs, even though the URL/results had reset. Both directory search forms now remount their uncontrolled fields when the server query changes, keeping displayed filters synchronized with the actual results without changing layout.

## Approved production migrations

1. `supabase/migrations/20261207215249_advertiser_directory.sql`: add nullable booking consent, private company/membership tables with RLS, automatic registration of real confirmed advertisers, the eligibility projection, and public/admin RPCs. Existing confirmed advertisers are imported privately without fabricating consent. It does not charge anyone, move slots or change campaigns.
2. `supabase/migrations/20261207220450_directory_audit_target.sql`: permit the new directory profile target in the existing admin audit ledger. Historical audit rows are preserved.

Applied through the Supabase migration connector as `20261207222802_advertiser_directory` and `20261207222810_directory_audit_target`. Historical migration filenames and remote history were preserved. Post-migration verification found 34 bookings and 11 contact records, with an unchanged booking status digest. Both directory tables have RLS; anonymous users cannot read contacts or call admin/consent-write functions. The public projection is intentionally anonymous-readable. There are currently no company profiles or eligible public listings. All four campaigns remain open and bookable at $449 front / $399 back.

Security advisors flag the intentionally public read-only projection and authenticated admin RPCs as security-definer functions; the limited public fields and admin authorization were reviewed and tested. Existing unrelated advisor notices remain unchanged. [Advisor reference](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable).

Release sequence: merge/push to GitHub main, stage a production Vercel build, verify it, then promote that exact build. Check production `/directory`, its metadata/sitemap entry, the optional checkbox, admin directory access and all four open area prices. Use read-only production checks rather than synthetic production reservations; populated listing and admin mutation scenarios were verified against the isolated local database.
