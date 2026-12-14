import { Panel } from "@/components/booking/hold-state-panel";
import { CartHoldTimer } from "@/components/booking/checkout-timer";
import { Notice } from "@/components/ui/primitives";
import { isDevTestModeActive } from "@/lib/dev/test-mode";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BookingSteps } from "@/components/booking/booking-steps";
import { ReservationSummary } from "@/components/checkout/reservation-summary";
import { AreaOrderSummary } from "@/components/checkout/area-order-summary";
import { ArtworkActionButton } from "@/components/booking/artwork-action-button";
import { buttonClass } from "@/components/ui/button";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  CART_COOKIE,
  ownedCart,
  cartGate,
  cartExpired,
} from "@/lib/booking/cart";
import { getReservationView } from "@/lib/checkout/reservation";
import { formatPrice } from "@/lib/format";
import { canChangePosition } from "@/lib/booking/change-position";
import {
  editAreaArtwork,
  reuseArtwork,
  releaseAreas,
} from "./actions";
export default function Page() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
        <Cart />
      </main>
      <SiteFooter />
    </>
  );
}
async function Cart() {
  const token = (await cookies()).get(CART_COOKIE)?.value;
  const admin = createAdminClient();
  const cart = await ownedCart(admin, token);
  if (!cart)
    return (
      <Panel title="No area reservation found.">
        <Link className="content-link inline-flex min-h-11 items-center" href="/book/multi">Choose areas</Link>
      </Panel>
    );
  if(cart.members.some(b=>b.paymentFlow==="manual_invoice" && b.status==="pending" && (!b.contact || !b.categoryId)) && !cartExpired(cart.members)) redirect("/book/cart/details");
  const invoice=cart.members.every(b=>b.paymentFlow==="manual_invoice");
  const views = await Promise.all(
    cart.members.map((b) => getReservationView(admin, b.id)),
  );
  const confirmed = cart.members.every((b) => b.status === "reserved");
  const expired = cartExpired(cart.members);
  const gate = cartGate(cart.members);
  return (
    <div className={confirmed && cart.members.length > 1 ? "space-y-5" : "mx-auto max-w-3xl space-y-5"}>
      {!confirmed && <BookingSteps current={3} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="public-title">{confirmed ? "Your areas are reserved" : "Your artwork"}</h1>
        {cart.members.every(b => b.status === "pending") && <CartHoldTimer
          extensionUsed={cart.members.some(b => b.holdExtensions > 0)}
          expiresAt={cart.members.map(b => b.holdExpiresAt!).sort()[0]} />}
      </div>
      {isDevTestModeActive() && (
        <Notice tone="warning">
          TEST reservation: no payment or live confirmation email.
        </Notice>
      )}
      {confirmed ? <p>{invoice
        ? "Nothing is due today. We’ll email a payment link when your postcard has 10 businesses. Each area has its own confirmation."
        : "Nothing was charged today. Each area has its own confirmation and retains the payment authorization you accepted."}</p>
        : !expired && cart.members.length > 1 && <p role="status" className="text-sm font-medium text-accent">
          {cart.members.filter(b => b.artworkReady).length} of {cart.members.length} ads ready
        </p>}
      {expired && (
        <p role="alert">
          This group is no longer available. Release the holds and choose your
          areas again.
        </p>
      )}
      <div className={confirmed && cart.members.length > 1 ? "grid gap-6 md:grid-cols-2" : "space-y-4"}>
        {cart.members.map((b, i) => (
          <section aria-label={views[i]?.zoneName} className="min-w-0 space-y-2 border-t border-line pt-4" key={b.id}>
            {views[i] && (confirmed ? <ReservationSummary provisional view={views[i]!} label={`Reservation summary for ${views[i]!.zoneName}`} /> : <AreaOrderSummary view={views[i]!} />)}
            {confirmed && <p>{views[i]?.campaign.taken ?? 0} of {views[i]?.campaign.total ?? 10} advertisers reserved · {formatPrice(b.priceCents)} {invoice ? "agreed price" : "authorized"} · Not charged today</p>}
            {b.reference && (
              <p className="font-semibold">Reference: {b.reference}</p>
            )}
            {!confirmed && !expired && (
              <>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  {b.artworkReady && <span className="text-sm font-medium text-accent">✓ Artwork saved</span>}
                  <form action={editAreaArtwork} className="sm:ml-auto">
                    <input type="hidden" name="bookingId" value={b.id} />
                    <ArtworkActionButton secondary={b.artworkReady} ariaLabel={`${b.artworkReady ? "Edit" : "Add"} artwork for ${views[i]?.zoneName ?? "this area"}`}>
                      {b.artworkReady ? "Edit artwork" : "Add artwork"}
                    </ArtworkActionButton>
                  </form>
                  {canChangePosition(b) && <Link href={`/book/cart/position?booking=${b.id}`} className="content-link inline-flex min-h-11 items-center text-sm">Change ad space</Link>}
                </div>
                {cart.members.some(
                  (other) => other.id !== b.id && other.artworkReady,
                ) && (
                  <details open={!b.artworkReady}>
                  <summary className="cursor-pointer py-1.5 text-sm text-muted">Use artwork from another area</summary>
                  <form action={reuseArtwork} className="mt-2 flex flex-wrap items-end gap-3 text-sm">
                    <input type="hidden" name="bookingId" value={b.id} />
                    <label className="min-w-0 flex-1 basis-52">
                      Use artwork from
                      <select
                        name="sourceId"
                        className="mt-1 block w-full rounded-lg border border-control-line bg-surface p-2.5 text-base"
                      >
                        {cart.members.map((other, j) =>
                          other.id !== b.id && other.artworkReady ? (
                            <option key={other.id} value={other.id}>
                              {views[j]?.zoneName}
                            </option>
                          ) : null,
                        )}
                      </select>
                    </label>
                    <ArtworkActionButton secondary>Use this image</ArtworkActionButton>
                  </form>
                  </details>
                )}
              </>
            )}
          </section>
        ))}
      </div>
      <section aria-label="Artwork and next step" className="flex flex-col justify-between gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-semibold">{cart.members.length === 1 ? "Total if this campaign fills" : "Total if all selected campaigns fill"}: {formatPrice(cart.members.reduce((n, b) => n + b.priceCents, 0))}</p>
          <p className="text-sm font-medium text-accent">Due today: $0</p>
        </div>
        {!confirmed && !gate && <Link className={buttonClass("primary")} href={invoice ? "/book/cart/payment" : "/book/cart/details"}>{invoice ? "Review and confirm" : "Continue to business details"}</Link>}
        {!confirmed && !expired && gate === "artwork_missing" && <p className="text-sm text-muted">Save artwork for each area to continue.</p>}
      </section>
      {!confirmed && <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        {invoice && !expired && <Link className="content-link inline-flex min-h-11 items-center" href="/book/cart/details">Edit business details</Link>}
        <details>
        <summary className="cursor-pointer py-3 text-sm text-muted">Start over with different areas</summary>
        <p className="my-3 text-sm text-muted">This releases every held space. To change just one space and keep your saved artwork, use “Change ad space” above.</p>
        <form action={releaseAreas}>
          <button className="underline">
            Release all areas and change selection
          </button>
        </form>
        </details>
      </div>}
    </div>
  );
}
