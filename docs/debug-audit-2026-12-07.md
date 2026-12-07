# Live site and admin audit — December 7, 2026

Baseline: GitHub main and Vercel production both at `2cae9a9619344fbc31359f563d69356f657748a0`.
Scope: public navigation, pricing, SEO, accessibility/reflow, reservations and artwork,
signed-in admin workspaces, backend health/security, email delivery and dependencies.
No application styles, layouts, visible copy, pricing rules or payment gates changed.

## Repaired in production

Resend rejected transactional messages with HTTP 403. Its sending domain had failed
verification. Vercel is the authoritative DNS provider, but the required email records
were missing. Added the exact records returned by the existing Resend domain:

- `resend._domainkey`: DKIM TXT record.
- `rsend`: CNAME to `rsend.forge.rmta.net`.
- `send`: CNAME to `send.forge.rmta.net`.

Resend subsequently reported the domain and all three records **verified**. Existing
Titan mailbox MX/SPF and website records were preserved. No test emails, manual retries,
customer messages, bookings or charges were submitted by this audit.

## Application fix

A production cancellation notification had been stuck in `email_preparation_failed`
since November 10. Its canceled booking still had a reference, contact and position,
but reservation rendering fetched its campaign using an anonymous public client.
Public RLS deliberately hides canceled campaigns. That returned no catalog and also
broke otherwise authorized private reservation views after the campaign ended.

Reservation history now passes its already-authorized client to both campaign and
position reads. Public catalog calls still default to the anonymous RLS client.
Existing booking-token and admin authorization checks remain in place; no database
policies or migrations were changed. A real-local-database regression failed before
the fix, then passed: the public catalog hides the canceled campaign, while authorized
history loads and the cancellation notification reaches the mock provider exactly once.

## Test and dependency corrections

The artwork browser fixture set only the front price to $1 and inherited the new $349
back price. It now explicitly sets both fixture prices to $1, preserving its immutable
price assertion. Production prices remain $399 front / $349 back; existing reservations
keep their originally agreed amounts.

Compatible development dependency updates: cross-spawn 7.0.6 → 7.1.2, ws 8.22.0 →
8.23.1, glob 13.0.6 → 13.0.7. The cross-spawn critical advisory is resolved; ws is clear.
Production dependencies have zero npm audit findings. The full development tree still
has 30 findings (13 high, 17 moderate; zero critical), including Vercel tooling and
glob/minimatch. Resolving these requires broader upstream tool updates/major dependency
changes; incompatible forced overrides were not introduced during this bug fix.

## Verification

- TypeScript, ESLint and production build: pass.
- Unit tests: 657 passed across 83 files.
- Local database integration tests: 207 passed; 3 skipped because real Stripe test
  credentials are unavailable. All payment behavior in this run uses mocks/test gates.
- Browser coverage: all 103 scenarios validated across the initial suite and affected
  reruns. Initial suite: 102 passed, one fixture-price failure identified above.
  After correction: all 12 artwork, multi-area reservation and admin scenarios passed,
  including the previously failing scenario and its remaining upload/crop/touch checks.
- Live SEO audit: 17 pages and 1,015 links/assets passed; metadata, canonicals,
  structured data, sitemap/robots, private noindex and redirects checked.
- Signed-in live admin: dashboard, campaign list/detail/edit, advertisers, artwork
  list/detail and private image previews, payments, areas and settings loaded without
  captured console errors. Existing open campaign area fields are intentionally locked;
  unused-draft area changes and conflict recovery passed the local browser suite.
- Live public homepage: sample-card flip, pricing and area navigation worked. Area
  availability correctly exposes Southern Westchester and closes expired campaigns.
- Production backend reports healthy; no Vercel error entries returned for the prior
  24 hours. All exposed admin RPCs inspected retain `private.require_admin()` guards.

## Owner decisions and limits

- Central, Northern and Eastern Westchester have passed reservation deadlines. The
  admin correctly requests a decision to extend or cancel. This audit did not change
  schedules, cancel reservations, approve artwork or enable payment collection.
- Seven historical provider-rejected deliveries remain in the ledger, several having
  exhausted their automatic retries. Domain verification is repaired, but a live inbox
  delivery test and deliberate review/retry of old notifications were not performed.
- The cancellation code fix requires release before the scheduled worker can prepare
  the outstanding cancellation notification. No manual production queue drain occurred.
- Supabase reports password-leak protection disabled and an existing zone-charge RLS
  performance advisory. Admin SECURITY DEFINER warnings were reviewed against explicit
  authorization guards rather than weakening/removing the protected admin functions.
- Browser and accessibility tests verify exercised flows, not every possible state or
  legal ADA compliance. Real Stripe settlement and live email receipt were not tested.
