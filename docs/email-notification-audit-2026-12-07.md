# Reservation and full-postcard email audit — December 7, 2026

## Live Resend and application evidence

- Inside914's Resend domain is verified with sending enabled and verified DKIM/SPF records.
- All ten messages available in the recent Resend list were delivered. They include customer cancellation notices, the contact form, and admin campaign alerts delivered to `info@inside914.com`.
- All twenty recent `email.sent` / `email.delivered` webhook events succeeded. The enabled endpoint is `https://inside914.vercel.app/api/resend/webhook` and subscribes to sent, delivered, delayed, bounced, complained, failed, and suppressed events.
- Production contains the required email, signing, encryption, admin-recipient, application-URL, and cron environment variables. Inspection used environment metadata and successful live deliveries; production secrets were not exported.
- The production outbox contains no pending customer email. There are no unresolved operational alerts and no active reservations yet on the fresh campaigns.
- Five failed owner-notification records remain as history from November's domain-verification outage (`provider_http_403`, eight attempts). Their originating alerts are resolved. These were not retried or deleted.

## Booking and ten-business trigger

- `confirm_invoice_cart` queues each customer's confirmation in the same database transaction as the reservation.
- `confirmInvoiceCart` promptly processes the confirmation outbox. The server action schedules owner notifications using Next's managed `after` callback.
- Exactly ten confirmed businesses create the full-postcard operational alert. Pending holds do not count. The notification links to the campaign's manual invoice/payment screen.
- Owner notifications use encrypted durable envelopes, stable idempotency keys, fenced claims, and signed delivery callbacks. A scheduled daily worker recovers interrupted processing; recovery is daily, not minute-by-minute.
- Existing full-postcard notifications have a campaign-scoped logical identity, so repeated confirmation or worker calls do not create duplicate emails.

## Verification

Extended `tests/integration/invoice-reservations.test.ts` with actual local artwork uploads and an injected mail provider. All tests use the isolated local Supabase database; no email provider requests or production reservations were created.

- Front/back confirmation messages have the correct $449/$399 prices, no-card and invoice-later wording, valid reservation access tokens, and one send on repeated processing.
- No full-card alert exists with nine confirmations or with the tenth spot merely held. The tenth confirmation creates the correct alert and invoice-screen link.
- Concurrent notification workers send once; repeated confirmation does not send again. Delivery callbacks are visible to the authenticated admin.
- Existing coverage verifies retryable failures, ambiguous provider outcomes, webhook authentication, duplicate/out-of-order callbacks, and admin-only retry actions.
- 37 integration tests across invoice reservations, email reliability, and customer operations passed.
- 699 unit tests, TypeScript, ESLint, and diff whitespace checks passed.

No runtime code, design, database schema, or production configuration changed. During the initial audit, the new workflow's exact confirmation/full-postcard messages were validated locally, while actual Resend delivery was verified from existing production traffic. The separately authorized live email previews are recorded below.

## Owner-authorized live email previews

After the audit, the owner explicitly requested both test messages at `info@inside914.com`, without live reservations. On December 7 at 3:56 p.m. America/New_York, both were sent through the connected Resend service from `Inside914 <no-reply@inside914.com>`:

- `[TEST] Inside914 reservation confirmation — no booking created`: `01a2524b-6f71-7d9f-a514-11adca3e7594`, Resend status **delivered**.
- `[TEST] Inside914: Postcard full — 10 businesses reserved`: `01a2524b-88c6-756f-ac48-730d03e1e000`, Resend status **delivered**.

The confirmation was rendered from the current application template with sample data and a prominent test notice; its button opens the homepage instead of a private reservation. The admin message uses the current full-postcard wording with a test notice and the admin payments link. Each send used a distinct stable idempotency key. No application database write, reservation, hold, invoice, or campaign change occurred. These sends verify actual provider delivery and let the owner inspect the templates; they do not represent new production booking-trigger executions.

The owner confirmed that both messages arrived and authorized merging, pushing, and updating production.
