import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { ButtonLink } from "@/components/ui/button";
import { releaseAreas } from "@/app/book/cart/actions";
import { BookingSteps } from "./booking-steps";
import { CartHoldTimer } from "./checkout-timer";
import { getReservationView } from "@/lib/checkout/reservation";
import { canChangePosition } from "@/lib/booking/change-position";
import { cartGate, type ownedCart } from "@/lib/booking/cart";
import { formatPrice } from "@/lib/format";
import { placementDimensions } from "@/lib/print/layouts";

export async function HeldAreas({ admin, cart }: { admin: SupabaseClient<Database>; cart: NonNullable<Awaited<ReturnType<typeof ownedCart>>> }) {
  const views = await Promise.all(cart.members.map(b => getReservationView(admin, b.id)));
  const needsDetails=cart.members.some(b=>b.paymentFlow==="manual_invoice" && (!b.contact || !b.categoryId));
  const active = cart.members.filter(canChangePosition);
  const next = needsDetails ? "/book/cart/details" :
    cart.members[0]?.paymentFlow === "manual_invoice" || cartGate(cart.members) ? "/book/cart" : "/book/cart/details";
  return <section aria-label="Your held areas" className="space-y-5">
    <BookingSteps current={1} />
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="public-title">Your selected areas</h1>
      {active.length > 0 && <CartHoldTimer expiresAt={active.map(b => b.holdExpiresAt!).sort()[0]} extensionUsed={active.some(b => b.holdExtensions > 0)} />}
    </div>
    <div className="divide-y divide-line border-y border-line">
      {cart.members.map((b, i) => {
        const view = views[i];
        return <section key={b.id} aria-label={view?.zoneName} className="flex flex-wrap items-center justify-between gap-x-4 py-3">
          <div>
            <h2 className="font-semibold">{view?.zoneName ?? "Selected area"}</h2>
            <p className="text-sm">{view?.positions.map(p => `${p.side === "front" ? "Front" : "Back"} · ${p.label}`).join(", ")} · {formatPrice(b.priceCents)}</p>
            {view && <p className="text-sm text-muted">Ad size: {placementDimensions(view.area)}</p>}
          </div>
          {canChangePosition(b)
            ? <Link href={`/book/cart/position?booking=${b.id}`} className="content-link inline-flex min-h-11 items-center text-sm">Change ad space</Link>
            : <p className="text-sm text-muted">{b.status === "reserved" ? "Reserved" : "This hold is no longer available."}</p>}
        </section>;
      })}
    </div>
    <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-start">
      <details className="text-sm text-muted">
        <summary className="cursor-pointer py-3">Start over with different areas</summary>
        <p className="mb-2">This releases all your held spaces.</p>
        <form action={releaseAreas}><button className="underline">Release all areas and start over</button></form>
      </details>
      <ButtonLink href={next}>{needsDetails ? "Continue to business details" : "Continue with your areas"}</ButtonLink>
    </div>
  </section>;
}
