# Manual directory visibility — December 7, 2026

Status: implemented and verified locally; production migration, GitHub push and Vercel deployment are pending approval.

## Behavior

Admin → Business directory → choose Preferred businesses, Awaiting campaign or Inactive history → Edit company and public listing → Directory visibility.

- **Automatic — paid and mailed:** the existing consent, payment and mailing eligibility rules apply.
- **Listed manually:** an opted-in company appears immediately and remains listed even if its postcard never fills or mails, or the campaign is canceled.
- **Hidden:** the company is removed from the public directory and remains available in admin for follow-up and restoration.

Consent is required for all public listings. Admins record a change note, and visibility changes are audited. Contact information, reservations, invoice amounts/statuses and directory membership history are not altered by these controls. Preferred/Awaiting/Inactive grouping continues to reflect real payment and campaign history, independently of public visibility.

The existing design and followable website links remain intact. Manual entries without a qualifying mailed campaign do not claim an advertised area. Booking opt-in, FAQ, directory, privacy and agent-readable text describe manual approval accurately without promising search ranking improvements.

## Migration and security

Apply `supabase/migrations/20261207224456_manual_directory_visibility.sql` before deploying this code. It adds a default-false `listing_override` to profiles, updates the explicitly public read-only projection, and adds `admin_save_directory_listing`. Existing profiles retain automatic behavior. No rows are deleted and no reservation/payment data is changed.

The new mutation requires an authenticated admin inside the database and server action, locks the profile, validates visibility/consent/URL/note, and writes an audit event in the same transaction. Anonymous and non-admin users cannot mutate profiles. Public results contain only business name, category, description, website, profile ID and genuine qualifying advertising areas. Private contacts and booking identifiers are not exposed. The previous RPC is retained for compatibility.

Production migration versions are assigned by Supabase MCP; record its returned version in `production-migration-report.md` at release rather than blindly pushing migration history.

## Verification

- TypeScript, ESLint and optimized production build passed.
- 725 unit/component tests across 91 files passed, including form refresh, consent, status grouping and website-link coverage.
- All 8 local directory integration tests passed: default automatic eligibility, manual publish/hide/restore, cancellation, consent revocation, authorization, input rejection, audit records and private data filtering.
- Exact full-row comparisons confirmed directory changes leave booking, contact, invoice and membership records unchanged.
- Browser verification on localhost at 1440 × 900 and 390 × 844 covered publication, hiding, restoration, public category search and unchanged unbilled reservation status. No horizontal overflow or browser console errors observed.
- Fixed a browser-discovered issue where the uncontrolled visibility selector could show the old default after a successful save; refreshed fields now match the saved profile. Added a regression test.
- Removed only the three synthetic local browser-fixture companies/campaigns. No production data, payments or emails were touched.

## Release and rollback

After approval: apply the reviewed migration, merge to main, push GitHub, deploy a staged Vercel production build, verify and promote it, then check live directory/admin on mobile and desktop. Do not create live test reservations.

If rollback is needed, prefer a forward fix or hide affected listings through admin. Do not drop the column or delete history. Rolling back the application alone does not undo manually approved public visibility in the database.
