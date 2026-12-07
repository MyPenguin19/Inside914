# Booking and admin audit — December 7, 2026

## Live checks before corrections

- Public area selection: Central, Southern, Northern and Eastern are all open, with ten available positions each, $449 front and $399 back. Database bookability and rendered availability agree.
- Selected a mix of front/back positions across all four areas. The UI calculated $1,696 with $0 due today and enabled the business-details action only after all four choices. No production holds or reservations were created.
- Checked public selection at 1440px desktop and 390px mobile widths, including switching areas and retaining position choices. No horizontal page overflow or captured console errors.
- Authenticated admin dashboard lists all four January 2027 campaigns as Taking reservations. Southern editor shows the correct area, prices, January 1 reservation deadline, January 3 artwork deadline and January 26–27 mailing window. Area/layout are correctly locked on an open campaign.
- Admin advertisers, payments, artwork, settings and advertising-area screens loaded. Mobile menu navigation worked. No captured browser console errors; Vercel returned no error logs for the inspected one-hour window.
- Route planner is a separate `/admin/routes` menu item. Campaign workspace has Overview, Advertisers & spaces, Artwork, Print & mail and Campaign settings only. No application code calls or saves campaign route plans. Historical table, types and migrations remain intact.

## Corrections

1. Mobile route maps fitted their bounds while hidden behind the list, producing an excessively zoomed view. Bounds now wait for a measurable container. Subsequent selections/resizes preserve user zoom, and a new lookup while hidden fits the latest routes when shown.
2. Position selection incorrectly displayed Business details as the current booking step. It now remains within Areas until the customer proceeds to contact information.
3. Advertiser list copy referred to saved cards. It now describes invoice status and labels the shared column Payment / amount, supporting both current and historical records.

No layout, styling, pricing, campaign data, database schema or booking/payment rules changed.

## Isolated end-to-end verification

The local stack used synthetic campaigns and contact information, with Stripe and live Resend sending disabled. Through the browser UI:

- Selected all four areas: Central F1, Southern B1, Northern F2, Eastern B2.
- Exercised required contact fields and the fixed Plumbing category.
- Uploaded a 1200×1200 PNG, used fill/zoom/movement/reset controls and saved it.
- Reused artwork across the remaining areas, reviewing and saving both front and smaller back placements.
- Reviewed the four-area $1,696 total at mobile and desktop widths, confirmed with no card, and received four reservation references.
- Verified all four records in admin, their category, artwork, prices and Not invoiced status. Inspected invoice controls and mobile advertiser detail without overflow.
- Reproduced the mobile route bug live, then verified the corrected local map shows the complete route extent. List/map switching, zoom and selection produced no captured console errors.

## Automated checks

- TypeScript and ESLint passed.
- Unit suite: 90 files, 699 tests passed, including three new route-map visibility/resize regressions and booking-step regression coverage.
- Local invoice integration suite: seven tests passed, covering server prices, category races and exclusivity, atomic multi-area handling, required contact/artwork, idempotent confirmation/outbox creation, full-card alert, manual invoice state and audit records, expired holds, and price preservation.

Production confirmation email delivery and production invoice mutations were not exercised with dummy customers. Their application/database behavior was covered locally; live production records were left unchanged.
