import { InvoiceConfirmation } from "@/components/checkout/invoice-confirmation";
import { invoiceReservationTerms } from "@/lib/checkout/invoice-terms";
import { confirmInvoiceAreas, editAreaArtwork } from "../actions";
import { ArtworkActionButton } from "@/components/booking/artwork-action-button";
import { Panel } from "@/components/booking/hold-state-panel";
import { CartHoldTimer } from "@/components/booking/checkout-timer";
import { cartConsentText } from "@/lib/checkout/terms";
import { BookingSteps } from "@/components/booking/booking-steps";
import { cookies } from "next/headers";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PaymentStep } from "@/components/checkout/payment-step";
import { AreaOrderSummary } from "@/components/checkout/area-order-summary";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  CART_COOKIE,
  CART_TERMS,
  ownedCart,
  cartGate,
} from "@/lib/booking/cart";
import { getReservationView } from "@/lib/checkout/reservation";
import { formatPrice } from "@/lib/format";
import { isDevTestModeActive } from "@/lib/dev/test-mode";
import { getStripePublishableKey } from "@/lib/env/public";
import {
  beginCartPayment,
  giveCartConsent,
  confirmAreas,
  simulateCartSetup,
} from "../actions";
export default function Page() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
        <Payment />
      </main>
      <SiteFooter />
    </>
  );
}
async function Payment() {
  const token = (await cookies()).get(CART_COOKIE)?.value;
  const admin = createAdminClient();
  const cart = await ownedCart(admin, token);
  if (!cart || cartGate(cart.members, true))
    return (
      <Panel title="Review your areas">
        <p className="text-muted">Complete artwork and details for every area before checkout.</p>
        <Link href="/book/cart" className="content-link inline-flex min-h-11 items-center">Return to areas</Link>
      </Panel>
    );
  const views = await Promise.all(
    cart.members.map((b) => getReservationView(admin, b.id)),
  );
  if (views.some(view => !view?.campaignName)) return <Panel title="Campaign details are unavailable."><p>Please try again.</p></Panel>;
  const invoice=cart.members.every(b=>b.paymentFlow==="manual_invoice");
  const total = cart.members.reduce((n, b) => n + b.priceCents, 0);
  const testMode = isDevTestModeActive();
  const contact = cart.members[0].contact;
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <BookingSteps current={4} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="public-title">{invoice ? "Review and confirm" : "Save your card. Pay $0 today."}</h1>
        {cart.members.every(b => b.status === "pending") && <CartHoldTimer
          extensionUsed={cart.members.some(b => b.holdExtensions > 0)}
          expiresAt={cart.members.map(b => b.holdExpiresAt!).sort()[0]} />}
      </div>
      {!invoice && <p>Your card is saved securely with Stripe. Each area is charged only after its campaign fills and is approved.</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <aside aria-label="Your order" className="min-w-0 space-y-4 rounded-xl bg-background-soft p-4 sm:p-5 lg:sticky lg:top-20 lg:order-2">
          {views.map(v => v && <div key={v.bookingId} className="border-b border-line pb-3">
            <AreaOrderSummary view={v} />
            {invoice && cart.members.length === 1 &&
              <form action={editAreaArtwork} className="mt-3">
                <input type="hidden" name="bookingId" value={v.bookingId} />
                <ArtworkActionButton secondary ariaLabel={`Edit artwork for ${v.zoneName}`}>Edit artwork</ArtworkActionButton>
              </form>}
          </div>)}
          <div className="space-y-1">
            <p className="font-semibold">{invoice ? "Total reservation price:" : "Combined authorized maximum:"} {formatPrice(total)}</p>
            <p className="font-semibold text-accent">Due today: $0</p>
          </div>
          <Link className="content-link inline-flex min-h-11 items-center text-sm" href={invoice ? "/book/cart" : "/book/cart/details"}>
            Back to your reservation
          </Link>
        </aside>
        <div className="min-w-0 space-y-4 lg:order-1">
          {invoice && contact && <section className="border-b border-line pb-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <h2 className="text-lg font-semibold">{contact.business_name}</h2>
              <Link href="/book/cart/details" className="content-link inline-flex min-h-11 items-center">Edit business details</Link>
            </div>
            <p>{contact.category}</p>
            <p className="mt-1">{contact.contact_name} · {contact.email} · {contact.phone}</p>
            {contact.website && <p className="text-muted">{contact.website}</p>}
          </section>}
        {invoice ? <InvoiceConfirmation terms={invoiceReservationTerms(cart.members.map((b,i)=>({name:views[i]!.campaignName!,amount:b.priceCents})))} action={confirmInvoiceAreas} /> : <PaymentStep
          multiple={cart.members.length > 1}
          publishableKey={testMode ? null : getStripePublishableKey()}
          testMode={testMode}
          termsVersion={CART_TERMS}
          consentText={cartConsentText(cart.members.map((b,i)=>({name:views[i]!.campaignName!,amount:b.priceCents})))}
          successHref="/book/cart"
          returnHref="/book/cart/complete"
          actions={{
            beginPayment: beginCartPayment,
            giveConsent: giveCartConsent,
            confirmReservation: confirmAreas,
            simulateCardSetup: simulateCartSetup,
          }}
        />}
      </div>
      </div>
    </div>
  );
}
