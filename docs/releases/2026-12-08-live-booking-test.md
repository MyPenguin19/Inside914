# Live booking and cancellation verification — December 8, 2026

The owner explicitly authorized one live booking with directory opt-in, a confirmation email to the business inbox, cancellation of only the test, and release of any fixes. No payment or invoice was sent through Stripe.

## Live result

- Confirmed `IN914-CCGBPM` for the clearly labeled `Inside914 LIVE TEST 2026-12-08` business through the live website: Central Westchester, back B4, $399 agreed price, $0 due today, Event services category, directory opt-in, and uploaded artwork. No card was requested or saved.
- Resend reported the actual reservation confirmation **delivered** to the owner-requested `info@inside914.com` inbox. The admin directory showed the test under Awaiting campaign, opted in but not public.
- Canceled only this reservation through the authenticated admin controls with a QA cleanup reason. Resend also reported the cancellation email **delivered**. Its live slot claims are zero; its booking, contact, artwork, opt-in and cancellation history remain available in admin. The test company moved to Inactive history and remains unpublished.
- A browser interruption expired an earlier, unconfirmed test hold. Released that hold through its own checkout controls before restarting. It has no confirmed reservation, invoice or email; its test-only contact history was retained.
- After cleanup, Central, Eastern, Northern and Southern Westchester are all open and bookable, each with ten available positions at 44900/39900 cents for front/back. The original Inside Diagnostics listing remains manually listed with consent.
- Server-side comparisons confirm all 34 original booking rows and all 11 original contact rows are unchanged. The unrelated pre-existing pending hold retains its original status and update timestamp. There were zero pre-existing manual invoices; there are still zero invoices other than the test's unbilled historical record. No existing payment status was changed.
- Desktop cancellation and mobile directory history were verified. At a 390px viewport the inactive directory view had no horizontal overflow, and the viewport was restored afterward.

## Countdown fix

Restarting an expired hold could leave an old countdown in a reused client component. After saving artwork, it could incorrectly say the new hold expired even while the server correctly accepted it. The timer now remounts when its server deadline or extension-used state changes. An extension still survives ordinary rerenders of the same hold. Markup, styling, booking rules and database data are unchanged by this fix.

The regression test reproduced the false expired message before the fix. Type checking, lint, all 729 unit tests and the optimized production build pass after it. The production migration history already contains every repository migration by its recorded name; no new schema change is needed or applied for this release.
