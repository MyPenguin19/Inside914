# Inside914 production schema initialization

## Advertiser directory release — December 7, 2026

Under explicit owner approval, applied the exact two reviewed migrations to `hsexthbomretpmqolkqw` through the Supabase migration connector:

| Source file | Production version | Source SHA-256 |
|---|---|---|
| `20261207215249_advertiser_directory.sql` | `20261207222802_advertiser_directory` | `8e4fecf4361f7c169bbafe074d363bf29aeb849552865fffa06f671913cd0cf3` |
| `20261207220450_directory_audit_target.sql` | `20261207222810_directory_audit_target` | `d885b6794a5bb21b29dd65d90c28c77ca39e4616058ae724afb83ddb4f5afa86` |

Verified RLS, anonymous/admin execution boundaries and the public read projection. All 34 booking statuses and 11 contacts were preserved; booking status digest before and after: `e77c055c84f640c490c649874e35c0f2`. No existing confirmed businesses qualified for import, so profiles, memberships and public entries start empty. All four current campaigns remain bookable at $449 front / $399 back. No production tests, email sends, payments or synthetic advertisers were created. See `advertiser-directory-release-2026-12-07.md` for application verification and security-advisor context.

Completed October 18, 2026 (America/New_York), under explicit approval to apply all ten migrations, including transitional drops. Target: Inside914 production Supabase project `hsexthbomretpmqolkqw`.

## Outcome

All ten original migrations applied successfully, sequentially, through the connected Supabase migration API. Before execution, production had no public/private application objects, no recorded migrations and no storage buckets. Historical SQL files were unchanged from source commit `351aa9014ce03541cfbcd6a41245dcc79b688d1f` and had previously passed a fresh isolated PostgreSQL 17 replay.

No seed.sql, supabase/dev-data, sample records, customers, zones, editions, slots, bookings or administrator memberships were created. The only inserted configuration records are the two private storage buckets required by the approved migrations. No Vercel configuration, Auth settings, Stripe resources, Resend configuration, deployment, Git push or merge was changed.

## Read-only post-application verification

- Ten successful migration history entries.
- Sixteen public application tables plus private.hold_attempts, all with RLS enabled.
- Both catalog views (slot_availability and slot_pairs) have security_invoker=true.
- All 17 application tables have exactly zero rows.
- artwork bucket: private, 20 MiB, JPEG/PNG.
- mailing-evidence bucket: private, 10 MiB, PDF/JPEG/PNG.
- Twenty-five foreign keys, 78 check constraints and 12 unique constraints in application schemas.
- Unique active-claim index booking_slots_one_active_claim exists with released_at IS NULL predicate.
- bookings_release_slots trigger exists and releases claims after release/cancellation.
- hold_slots, extend_hold, confirm_booking and note_hold_attempt are executable by service_role, not anon/authenticated.
- Admin RPCs deny anon execution and permit authenticated execution; their existing internal admin checks remain intact.

No mutating production tests were run. This confirms schema installation, not an operational deployed booking flow. Empty catalog tables mean there are no campaigns for the website to display yet.

## Migration history mapping — required before future CLI pushes

The Supabase CLI lacked a Management API access token, so no CLI push was performed. The connector generated new UTC version numbers while applying the exact original SQL under its original descriptive name. Original repository filenames and SQL were preserved. The version prefix 20261019 reflects UTC; execution was still October 18 in New York.

Do not blindly run db push from the original checkout: its original version timestamps differ from production's recorded timestamps. Before the next production schema change, reconcile history in a separately reviewed workflow, or use the same connector workflow with this explicit mapping. Do not reapply these ten migrations, silently rename historical files, or repair remote history without review. No history repair was performed here.

| Original migration file | Recorded production version | Original file SHA-256 |
|---|---|---|
| 20261016040006_catalog.sql | 20261019010920 | `5a0b07292d7480579cbf671a889d541819db5afdadb1993e3f8d902e8b690b8b` |
| 20261016040245_catalog_public_read.sql | 20261019010927 | `5ff17acde8cfedc3b79e09c873a0002dae08a928dc79f0ebde4cf23089fd90a6` |
| 20261016043850_reservations_hold.sql | 20261019010931 | `59e9b577146e301fa9d3c4ed6e8c6d7f12b07aeb0c48d9c0639116aa0d2a88fa` |
| 20261016045929_bookings_multi_slot_hold.sql | 20261019010938 | `2d3bf7608ed5c96ac607b42548ca095d6b3d2e263ccf7ef41d43266595c8a525` |
| 20261016053626_artwork_storage_and_hold_extension.sql | 20261019010942 | `d61d8a3e4fae24757b355fa250322dee88ca68f27103b0cdfff67a84fcaa74c3` |
| 20261016184224_checkout_and_confirmation.sql | 20261019010951 | `86aaf463522747e0b93dd84899ddbff5c06abea1a3c2a0f00dcfe4b8d1a2e354` |
| 20261017035938_slot_occupancy_and_hold_rate_limit.sql | 20261019011109 | `bc1759c9a50c17a93973cb49cae802b8794feaa4f1b599554b98cfae2ad387ee` |
| 20261017041155_server_pricing_and_setup_status.sql | 20261019011117 | `3f0d5efe328f85a58488c83d794696857724765607e742297f430634a702902d` |
| 20261017041706_consent_amount_any_price.sql | 20261019011120 | `abd6c07b0840f3a128613efd2695bd634a8c4ca826e492403ae2a17c58a1346c` |
| 20261018000221_admin_operations.sql | 20261019011123 | `6ec907fda1a053a3982387ade6024470dbea1cc43d1cd768ec4a8f5c81cc5948` |

## Hosted advisor findings

Security advisors reported warnings, not a clean bill of health:

- Ten authenticated SECURITY DEFINER admin RPC warnings. These functions intentionally gate access through private.require_admin(), with fixed search paths. Do not revoke authenticated execution indiscriminately; it would break the designed admin path.
- public.rls_auto_enable() is also flagged as executable by anon/authenticated. Read-only inspection shows it returns event_trigger and auto-enables RLS on created public tables. This function is absent from the ten repository migrations. The generic advisor's REST-callability claim should not be treated as proof of an exploitable RPC for an event-trigger return type. Review its hosted-project privileges separately; no extra revokes were authorized or applied.
- Informational: private.hold_attempts has RLS with no policies, matching its private server-only design.

[Public security-definer remediation](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) · [Authenticated security-definer remediation](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable) · [RLS without policies](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).

Performance informational findings: ten unindexed foreign keys (mostly admin/reviewer references), no primary key on private.hold_attempts, and fourteen unused indexes on the new empty schema. None were modified as part of this exact migration-only approval.

[Unindexed foreign keys](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys) · [No primary key](https://supabase.com/docs/guides/database/database-linter?lint=0004_no_primary_key) · [Unused indexes](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index).

## Stop boundary

Stopped after applying and verifying the approved schema. Next work remains separately authorized: Vercel credentials/environment configuration, production Auth configuration, first-admin bootstrap, real owner-approved catalog data, webhook/email connectivity and deployment. No credentials were printed or committed in this operation.

## Campaign operations release — October 20, 2026

Applied only `20261020045228_campaign_operations_house_artwork.sql` after a fresh 35-migration content audit and verified logical database backup. Production records it as `20261020052758_campaign_operations_house_artwork`. SQL MD5: `b22c03e55905ba8e7a0b6aa31f64ad23`; source SHA-256: `b553181592892d5d5288b2bff3d7c9db9424aebbadcfdf545d318a95ee68b3fb`.

Verified the private PNG bucket, house-artwork RLS/admin-only read policy, restricted RPC execution and fixed search paths, and enabled mailing-readiness trigger. Campaign and booking row digests remained identical before/after application. Central and Eastern remain open with one confirmed reservation each; Northern and Southern still have no campaigns. No blind database push or history repair was performed.

Backup verification read the complete custom archive and restored campaign/booking data into temporary local tables with exact matching digests. Database backups do not include Storage file bytes. The backup remains private and outside Git. This release preserves `LIVE_COLLECTION_RELEASED=false` and production `INSIDE914_COLLECTION_MODE=disabled`. No Stripe operations are part of release verification.

## Admin campaign area correction — November 12, 2026

The owner approved “Apply migration and release fixes.” Applied the exact local `20261113043000_admin_campaign_area_correction.sql` through the Supabase migration connector. Production records it as `20261113045055_admin_campaign_area_correction` (November 13 UTC). Source SHA-256: `72c0d9b286624143026d9aa208590b7de6bff124271c64f3399a3006dded2666`. Historical files and remote migration records were not rewritten.

Post-application read-only checks confirmed area-change eligibility for the reported unused draft, unchanged campaign values, restricted private helper execution, and retained administrator guards and empty search paths. No customer or campaign rows were changed. See `docs/admin-debug-audit-2026-11-12.md` for regression coverage and remaining provider-test limits.

## Front/back placement pricing — November 16, 2026

Under the owner's request to update frontend, backend and pricing logic, merge, push and deploy, applied only `20261117032918_front_back_placement_pricing.sql`. Production records it as `20261117035408_front_back_placement_pricing` (November 17 UTC). Source SHA-256: `93e52e2edc8d1586497707db3a46bbf552533bc949319b0abb32c896a15bedf3`.

Four active campaigns now offer front positions for 39900 cents and back positions for 34900 cents. Existing booking prices and consent amount/version digests match their pre-migration baselines exactly. RLS, service-only hold/change RPC access and invoker-security availability remain intact. No tests, seed records, real payments or email sends were run in production. See `docs/front-back-pricing-release.md` for pricing snapshots, consent protection, validation and deployment evidence. Historical migration filenames remain unchanged.

## Card-free reservations — December 7, 2026

The owner explicitly approved applying the reviewed migration, merging and pushing to GitHub, and deploying to Vercel. Applied only `20261207180000_card_free_reservations.sql`; Supabase records it as `20261207184105_card_free_reservations`. Preserve that mapping rather than replaying or renaming the migration.

Verified 41 canonical categories, admin-readable RLS-protected invoice and acceptance tables, service-only confirmation RPC execution, and no anonymous invoice access. The 32 existing bookings retain their prices, statuses, references and saved-card identifiers; their aggregate fingerprint is identical before and after. Three closed campaigns and one open campaign now offer new holds at 44900/39900 cents. The cancelled campaign remains unchanged.

Security advisors retain the expected authenticated SECURITY DEFINER warnings for admin RPCs, including the two new functions, which explicitly call `private.require_admin()` with an empty search path. Server-only tables intentionally have RLS without client policies. The existing leaked-password-protection setting remains disabled; no Auth settings were changed as part of this release. See `card-free-reservations.md` for workflow verification and the four historical reservations requiring category assignment.

## Campaign route plans — December 7, 2026

The owner approved the route planner migration, GitHub push and Vercel deployment. Applied the exact `20261207194256_campaign_route_plans.sql` through the connector; production records it as `20261207195958_campaign_route_plans`. Source SHA-256: `77467ae9da283cc7d81e154e3fa10bace0a326b178683be0c43e3fd864d2d884`. Historical filenames and production history were not rewritten.

Read-only verification confirmed RLS and the admin-only SELECT policy, authenticated reads without direct INSERT access, authenticated-only RPC execution, the fixed empty search path, and zero plan rows. The RPC retains its internal admin guard, campaign lock, revision checks and audit event. No campaign, booking, payment or mailing data was changed, and no production test fixtures were created. See `admin-route-planning-verification.md` for local functional and browser coverage.

## Archived campaign replacement — December 7, 2026

The owner explicitly approved applying the Southern Westchester fix, merging, pushing and deploying. Applied the exact `20261207193141_archived_campaign_replacement.sql` through the connector, recorded as `20261207201650_archived_campaign_replacement`. Source SHA-256: `37469abfec8ae190ca9a9bdb37acbb5a87d5d938f2dafc1e7fdd2d705785ec2f`.

The new unique index restricts duplicate area/month pairs to unarchived campaigns. The aggregate campaign fingerprint was `30371afe8499f1f7082e0eade624ee5a` both before and after migration, confirming existing rows were unchanged. Local regression verified replacement creation and opening, retained duplicate protection, archived-campaign restrictions, reservation/spot history preservation, and audit records.

Created and opened Southern Westchester — January 2027 through the authenticated admin UI and audited RPCs, ID `bba6673a-6055-4e86-869b-1cb6da422253`. Read-only production verification shows all four areas open with 10 available spaces each, 44900/39900-cent front/back prices, approximately 5,000 homes, January 1 reservation deadline, January 3 artwork deadline (both 11:59 p.m. America/New_York), and January 26–27 mailing windows. No customer test reservations were created.

## Manual directory controls and standalone company creation — December 7, 2026

The owner explicitly approved the migrations, merge, push and deployment, and requested an Inside Diagnostics listing. Applied the exact reviewed SQL through the connector without rewriting historical filenames or remote history:

| Original migration file | Production version | Source SHA-256 |
|---|---|---|
| `20261207224456_manual_directory_visibility.sql` | `20261207231207_manual_directory_visibility` | `94f5906b241e589405180183e35ee1a0f63df65eeaa469678a48b5fb3dff5caf` |
| `20261207230758_admin_directory_company_creation.sql` | `20261207231414_admin_directory_company_creation` | `337313cd504656eac87f64a9795c22dc9493373a9aca9df0b649398fd8fb8550` |

Post-application verification confirmed profile RLS, internal admin guards, empty search paths and authenticated-only execution of both mutation RPCs. Existing full-row digests remained unchanged: 34 bookings `40ce76ae4745516ea254bc5e62d1ca5a`, 11 booking contacts `d95c5fdbf9a4a981e2807a973eb66a62`, and zero manual invoices `d41d8cd98f00b204e9800998ecf8427e`.

Security advisors continue to flag the intentional read-only public directory projection and internally guarded authenticated admin functions, private server-only RLS tables without client policies, and the previously disabled leaked-password protection. No Auth settings were changed. The new mutations do not change bookings, booking contacts, invoices or campaign eligibility. See `manual-directory-visibility-2026-12-07.md` for local verification and release procedure.

## Central Westchester test reservations — December 14, 2026

| Source file | Production version | Source SHA-256 |
|---|---|---|
| `20261214235805_classify_january_central_test_reservations.sql` | `20261214235959_classify_january_central_test_reservations` | `9f016a2d774cb70083d9df02d3f686696715462c49e620e27778b0c60f77f5e4` |

The owner identified the ten confirmed January 2027 Central Westchester reservations as tests. All ten had unbilled manual invoices, no saved cards or charges, and no printer commitments. The migration verified the exact set of booking IDs, business names and positions against a reviewed SHA-256 digest, corrected their test flags and recorded each change in the audit log. It leaves booking status and slot assignments to the authenticated admin workflow.

The owner-authorized cancellations released F1–F6 and B1–B4. Admin history was retained. The delivery log showed all ten cancellation notices suppressed as tests. The obsolete full-campaign alert was dismissed. The campaign remained open and the public position picker showed all ten spots available. Checksums of the other 41 booking rows and all manual invoice rows stayed unchanged. No schema or application logic changed.
