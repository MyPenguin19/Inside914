# Advertiser directory and booking clarity — December 7, 2026

Status: implemented and verified locally; the new database migrations have not been applied to production. No production reservations, payment statuses, mailing records or emails were created or modified during this work.

## Public directory and booking

- `/directory` uses the existing Inside914 header, footer, typography, controls and cards. Search by business/service, fixed category and advertising area. Filters work as ordinary GET forms, and listings are server rendered with pagination.
- Booking contact details include an optional, initially unchecked directory consent box. Consent is saved atomically alongside the existing category/contact transaction, without changing inventory, pricing, artwork or confirmation rules.
- Public listing requires an opted-in, enabled company with at least one real launch-price reservation that is confirmed, manually marked paid, and attached to a mailed or completed campaign. No test, pending, canceled, released, unpaid or unmailed reservation can qualify.
- A confirmed reservation alone creates a private company record. Public listing never precedes payment and mailing. Completed advertisers remain eligible without an expiry date; refunds/cancellation/status corrections remove eligibility unless another completed campaign still qualifies them.
- Public data contains only business name, directory description, website, category and the areas in which the company advertised. Contact names, email addresses, phone numbers, reservation IDs and invoice references remain private.
- Directory links use `rel="sponsored noopener"`, because inclusion is an advertising benefit. This follows Google's guidance for paid/advertising links, rather than promising a do-follow ranking benefit: https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links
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

- 712 unit tests across 91 files passed.
- 14 local integration tests passed (directory and invoice reservations): optional/revocable consent, required paid+mailed state, no-consent exclusion, public field privacy, admin hide/restore and audited edits, refund/cancellation, persistence after completion, grouping repeat advertisers, preserving admin edits, excluding test reservations, RLS and RPC authorization, URL validation, and existing no-card/category/email/outbox/full-card behavior.
- TypeScript, ESLint, `git diff --check` and production build passed. No Stripe or Resend credentials were used for local verification.
- Browser checks on localhost verified public category/area filtering, empty state, sponsored website links, mobile/desktop layout, admin private lists, actual hide/restore actions, referral-link edits and contact-form opt-in through the server action into the unchanged artwork screen.
- Found and corrected stale checkbox state after Back navigation: saving invalidates the details page, and the checkbox remounts when its persisted preference changes. Both opt-out and opt-in round trips were verified in the browser; the remount regression is covered by a component test.
- Synthetic public-preview companies/campaigns were removed from the local database after checks. The local browser-test hold was released. Existing live records were untouched.

## Release changes requiring approval

1. `supabase/migrations/20261207215249_advertiser_directory.sql`: add nullable booking consent, private company/membership tables with RLS, automatic registration of real confirmed advertisers, the eligibility projection, and public/admin RPCs. Existing confirmed advertisers are imported privately without fabricating consent. It does not charge anyone, move slots or change campaigns.
2. `supabase/migrations/20261207220450_directory_audit_target.sql`: permit the new directory profile target in the existing admin audit ledger. Historical audit rows are preserved.

Apply both before publishing the application, because checkout and directory pages call the new RPCs. Then merge/push to GitHub main and deploy to Vercel under the existing explicit release workflow. Verify production `/directory`, its metadata/sitemap entry, the optional checkbox, admin directory access and all four open area prices. Use read-only production checks rather than synthetic production reservations.
