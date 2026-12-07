# Carrier route planning

Adapted from the owner's RoutePost/dist/app.js and supplied USPS snapshot.
Leaflet 1.9.4 is installed from npm with its BSD-2-Clause license retained in the package.
The source data snapshot for ZIP 10510 was retrieved November 23, 2026 and is labeled as a fallback.

Admin only: the standalone `/admin/routes` page and ZIP lookup action verify the signed-in admin.
The optional tool is separate from the campaign workflow and performs no database writes.
Selections can span ZIP codes and stay in page memory until navigation or reload. CSV export
keeps a copy of the selection, counts, source and retrieval date. Counts are estimates, not
guaranteed delivery totals. The UI warns before leaving unexported selections behind.

The historical campaign_route_plans table and migration remain intact for history, but are no
longer used by the application. No campaign, booking, pricing, payment or mailing state changes.
