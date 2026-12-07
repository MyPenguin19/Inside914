# Carrier route planning

Adapted from the owner's RoutePost/dist/app.js and supplied USPS snapshot.
Leaflet 1.9.4 is installed from npm with its BSD-2-Clause license retained in the package.
The source data snapshot for ZIP 10510 was retrieved November 23, 2026 and is labeled as a fallback.

Admin only: ZIP lookup and save actions verify the signed-in admin. Plans are internal drafts,
separate from bookings, public campaign quantities, price, payment, and postal submission.
Selections can span ZIP codes. Saved counts are dated snapshots, not guaranteed delivery totals.
The database RPC serializes writes by campaign, rejects stale revisions, and audits every change.

Apply the campaign_route_plans migration before deploying. No changes to existing campaign data.
