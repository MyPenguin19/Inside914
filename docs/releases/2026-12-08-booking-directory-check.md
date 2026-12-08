# Booking and directory verification — December 7–8, 2026

## Fix

Returning from artwork could show an empty business-category dropdown despite a saved category. The uncontrolled select now remounts when its saved category changes. Other contact fields and unsaved edits survive validation responses. No design, price, payment, schema or contact-history changes.

The regression test failed before the fix and passes after it. Typecheck, lint and all 727 unit tests passed. The two booking/directory integration suites passed all 19 tests against isolated local Supabase.

## Live checks

- At 1440 × 900 and 390 × 844, Central, Eastern, Northern and Southern Westchester were bookable with ten available positions each, $449 front and $399 back. Selecting/changing positions retained other areas and the correct $1,696 four-area example total. Live checkout stopped before creating holds.
- Directory search/category filters and clear-filter controls worked. Inside Diagnostics's website link retains `rel="noopener"` only. Private company email is absent from the public directory.
- Hid Inside Diagnostics using desktop admin, verified zero public listings, restored it with mobile admin, then verified its public listing returned. Both changes have audit notes. Manual company creation is covered by integration tests and the preceding live release verification; no duplicate live company was created.
- Mobile booking, directory and admin controls had no horizontal overflow. No browser console errors were observed in the tested flows.
- Server-side comparisons confirm all 34 original booking records and all 11 contact records remain unchanged. An unrelated new pending hold appeared during the overnight interruption, with no contact or invoice; it was left untouched. Manual invoice count remains zero. Inside Diagnostics remains listed manually with consent.

## Isolated end-to-end booking

Tested contact validation, optional directory consent saved both off and on, category restoration after Back navigation, front upload/crop/reset, mobile reuse of artwork for a back position, saved artwork, $848 total, $0 today and confirmation without a card. Both local test reservations reached `reserved`, with the saved category and opt-in intact. No live reservations, customer emails or payments were created.

## Loading observations

Compressed public HTML responses for home, directory, filtered directory, areas, booking selection and admin login returned HTTP 200. Measured time to first byte was 0.07–0.16 seconds and total response time about 0.11–1.01 seconds. These are request timings from this connection, not Core Web Vitals or a guarantee on all devices/networks. Loading boundaries and disabled pending buttons were visible during server work; no persistent loading failure was observed. No caching changes were made to availability or private customer data.

The production runtime error-log scan before release returned no error entries. Existing database-advisor notices were reviewed; no new schema/security change is part of this fix.
