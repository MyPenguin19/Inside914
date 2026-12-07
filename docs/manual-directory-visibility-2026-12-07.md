# Manual directory visibility — December 7, 2026

Status: implemented and verified locally. The owner approved the production migrations, merge, push and deployment. Both production migrations have been applied and verified; live release verification is reported in the accompanying chat.

## Behavior

Admin → Business directory → choose Preferred businesses, Awaiting campaign or Inactive history → Edit company and public listing → Directory visibility.

- **Automatic — paid and mailed:** the existing consent, payment and mailing eligibility rules apply.
- **Listed manually:** an opted-in company appears immediately and remains listed even if its postcard never fills or mails, or the campaign is canceled.
- **Hidden:** the company is removed from the public directory and remains available in admin for follow-up and restoration.

Consent is required for all public listings. Admins record a change note, and visibility changes are audited. Contact information, reservations, invoice amounts/statuses and directory membership history are not altered by these controls. Preferred/Awaiting/Inactive grouping continues to reflect real payment and campaign history, independently of public visibility.

The existing design and followable website links remain intact. Manual entries without a qualifying mailed campaign do not claim an advertised area. Booking opt-in, FAQ, directory, privacy and agent-readable text describe manual approval accurately without promising search ranking improvements.

The collapsed **Add company** form can create a manually listed, opted-in company without a booking. It stores private contact details only in the directory profile and places the company in Inactive history, where admins can hide or restore it. Duplicate email/business identities are rejected without overwriting existing records. A later booking with that identity connects to the same profile and preserves manual edits. Inside Diagnostics uses the Asbestos testing category; its actual listing is added through this form at release. The public desktop and mobile top menus now include **Directory**, with the existing design preserved.

## Migration and security

Applied `supabase/migrations/20261207224456_manual_directory_visibility.sql` before deploying this code. It adds a default-false `listing_override` to profiles, updates the explicitly public read-only projection, and adds `admin_save_directory_listing`. Existing profiles retain automatic behavior. No rows are deleted and no reservation/payment data is changed.

Also applied `20261207230758_admin_directory_company_creation.sql`. Its admin-only RPC creates a standalone profile and calls the same validated visibility transaction. Invalid details roll back the entire creation. Both RPCs retain internal admin checks, empty search paths, and no anonymous execution. Profile RLS remains enabled.

The new mutation requires an authenticated admin inside the database and server action, locks the profile, validates visibility/consent/URL/note, and writes an audit event in the same transaction. Anonymous and non-admin users cannot mutate profiles. Public results contain only business name, category, description, website, profile ID and genuine qualifying advertising areas. Private contacts and booking identifiers are not exposed. The previous RPC is retained for compatibility.

Production versions are `20261207231207_manual_directory_visibility` and `20261207231414_admin_directory_company_creation`; exact mappings and hashes are recorded in `production-migration-report.md`. All 34 existing bookings, 11 booking contacts and zero manual invoices retained identical full-row digests after both migrations.

## Verification

- TypeScript, ESLint and optimized production build passed.
- 726 unit/component tests across 91 files passed, including form refresh, consent, status grouping and website-link coverage.
- All 10 local directory integration tests passed: default automatic eligibility, manual publish/hide/restore, standalone creation, duplicate rejection, later booking linkage, cancellation, consent revocation, authorization, input rejection, audit records and private data filtering.
- Exact full-row comparisons confirmed directory changes leave booking, contact, invoice and membership records unchanged.
- Browser verification on localhost at 1440 × 900 and 390 × 844 covered publication, hiding, restoration, public category search and unchanged unbilled reservation status. No horizontal overflow or browser console errors observed.
- Fixed a browser-discovered issue where the uncontrolled visibility selector could show the old default after a successful save; refreshed fields now match the saved profile. Added a regression test.
- Additional browser verification covered standalone company creation, zero reservations, and the Directory navigation link at both viewport sizes. The synthetic local profile and its audit events were removed afterward.
- No production test reservations, payments or emails were created. Production verification uses the owner-requested Inside Diagnostics listing.

## Release and rollback

Release procedure: merge to main, push GitHub, deploy a staged Vercel production build, verify and promote it, then check live directory/admin on mobile and desktop. Add Inside Diagnostics through the authenticated admin form, verify hiding/restoration, and leave it manually listed. Compare booking/contact/invoice digests again afterward. Do not create live test reservations.

If rollback is needed, prefer a forward fix or hide affected listings through admin. Do not drop the column or delete history. Rolling back the application alone does not undo manually approved public visibility in the database.
