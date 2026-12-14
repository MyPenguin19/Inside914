import { CheckoutBlocked } from "@/components/checkout/checkout-blocked";
import { after } from "next/server";
import { ReservationSummary } from "@/components/checkout/reservation-summary";
import { TestCheckoutNotice } from "@/components/checkout/test-checkout-notice";
import { TestReservationBanner } from "@/components/checkout/test-reservation-banner";
import { Eyebrow } from "@/components/ui/primitives";
import { Timeline } from "@/components/ui/timeline";
import { formatDeadline, formatPrice } from "@/lib/format";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { loadCheckoutContext } from "@/lib/checkout/context";
import { processOutboxForBooking } from "@/lib/email/outbox";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = { title: "You're reserved · Inside914" };

export default function ConfirmedPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
        <Confirmed />
      </main>
      <SiteFooter />
    </>
  );
}

async function Confirmed() {
  const context = await loadCheckoutContext({ contact: true, allowConfirmed: true });
  if (context.kind !== "ok") return <CheckoutBlocked reason={context.reason} editionId={context.editionId} />;
  const { booking, view } = context;
  if (booking.status !== "reserved") return <CheckoutBlocked reason="contact_missing" />; // not confirmed yet: back to checkout

  // Preserve the idempotent retry, but do not hold the confirmation screen open
  // while an external email provider responds. The outbox also retains retries.
  after(async () => { await processOutboxForBooking(createAdminClient(), booking.id).catch(() => {}); });

  if (view.isTest) {
    return (
      <div className="flex flex-col gap-4">
        <TestReservationBanner />
        <section className="border-b border-line pb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Test reference {view.reference}</p>
          <h1 className="mt-2 public-title">Test reservation complete</h1>
          <p className="mt-3 text-muted">
            The full booking flow ran end to end for {view.businessName}. The position is held in the development
            database only. Clear test reservations with <code>npm run dev:clear-test-reservations</code>.
          </p>
        </section>
        <ReservationSummary view={view} amountLabel="Amount (TEST, not authorized)" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      {view.pricingMode === "test" && <TestCheckoutNotice />}
      <section className="border-b border-line pb-5">
        <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-xl text-white">
          ✓
        </span>
        <Eyebrow className="mt-4">Reservation {view.reference}</Eyebrow>
        <h1 className="mt-3 public-title">Your advertising space is reserved.</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">
          Thank you, {view.businessName}. <strong className="text-foreground">No payment has been collected.</strong> We&apos;ll
          charge the authorized {formatPrice(view.priceCents)} only if every space on the postcard is reserved and the
          campaign is approved for print. If it doesn&apos;t fill by {formatDeadline(view.artworkDeadline)}, your reservation
          is canceled without charge.
        </p>
        <p className="mt-3 text-muted">
          {view.emailSent ? (
            <>
              We&apos;ve emailed a confirmation to <strong className="text-foreground">{view.email}</strong> with a private
              link to view your reservation any time.
            </>
          ) : (
            <>
              A confirmation with a private link to your reservation will be emailed to{" "}
              <strong className="text-foreground">{view.email}</strong>. Please keep your reference,{" "}
              <strong className="text-foreground">{view.reference}</strong>.
            </>
          )}
        </p>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <ReservationSummary view={view} amountLabel="Authorized future charge" />
        <section className="border-t border-line pt-4">
          <h2 className="section-title">Campaign status</h2>
          <p className="mt-2 text-sm text-muted">
            <strong className="text-foreground">Selling spaces:</strong> {view.campaign.taken} of {view.campaign.total} spaces
            are taken. The postcard is printed and mailed only after it fills and we approve it for print.
          </p>
          <h2 className="mt-4 section-title">What happens next</h2>
          <div className="mt-4">
            <Timeline
              label="What happens next"
              steps={[
                { title: "Artwork review", state: "current", description: "We check your ad with our printer." },
                { title: "Postcard fills", state: "upcoming", description: "We charge your saved card and email you." },
                { title: "Print and mail", state: "upcoming", description: "Your private link shows the campaign's progress." },
              ]}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
