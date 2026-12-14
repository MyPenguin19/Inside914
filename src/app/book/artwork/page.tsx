import { positionLabel } from "@/lib/booking/products";
import { getStagedArtwork } from "@/lib/artwork/service";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  extendCurrentHold,
  finalizeArtworkUpload,
  requestArtworkUpload,
  saveArtworkLayout,
} from "@/app/(public)/actions/artwork";
import { ArtworkStudio } from "@/components/artwork/artwork-studio";
import { BookingSteps } from "@/components/booking/booking-steps";
import { HoldStatePanel } from "@/components/booking/hold-state-panel";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { loadHoldContext } from "@/lib/booking/hold-context";

export const metadata = { title: "Add your artwork · Inside914" };

const MAX_EXTENSIONS = 2; // matches the check in public.extend_hold()

export default function ArtworkPage({ searchParams }: { searchParams: Promise<{ upload?: string; space?: string }> }) {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
        <div className="mx-auto max-w-4xl">
          <BookingSteps current={3} />
          <Studio searchParams={searchParams} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

async function Studio({ searchParams }: { searchParams: Promise<{ upload?: string; space?: string }> }) {
  const context = await loadHoldContext();
  if (context.kind !== "active") {
    return <HoldStatePanel state={context.kind} editionId={context.kind === "expired" ? context.editionId : undefined} />;
  }
  const { booking, area, otherSlots } = context;
  if(booking.paymentFlow==="manual_invoice"&&!booking.categoryId)redirect("/book/cart/details");
  const { upload, space } = await searchParams;
  const artwork = (upload ? await getStagedArtwork(createAdminClient(), booking.id, upload) : null) ?? context.artwork;
  return (
    <div className="mt-5">
      <header className="mb-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h1 className="public-title">{artwork ? "Edit your artwork" : "Add your artwork"}</h1>
          {booking.cartId && <Link href="/book/cart" className="content-link inline-flex min-h-11 items-center text-sm">Back to your areas</Link>}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 text-sm">
          <span className="font-semibold" data-testid="artwork-area">{booking.zoneName}</span>
          <span>{positionLabel(booking.size, booking.positions)}</span>
          {booking.cartId && booking.productModel === "square_v1" &&
            <Link href={`/book/cart/position?booking=${booking.id}`} className="content-link inline-flex min-h-11 items-center">Change ad space</Link>}
        </div>
        {space === "changed" && <p role="status" className="text-sm text-accent">Your ad space has been updated. Check the fit before saving.</p>}
      </header>
      {booking.size === "both_sides" && <p className="mb-4 text-sm text-muted">This image and crop will be used on both front and back. You can review both sides on the next step.</p>}
      <ArtworkStudio
        layoutKey={booking.layoutTemplate}
        key={booking.cartId ? `${booking.id}:${artwork?.version ?? "empty"}` : booking.id}
        nextHref={booking.cartId ? "/book/cart" : undefined}
        hold={{ expiresAt: booking.expiresAt, extensionsLeft: booking.cartId ? Math.max(0,1-booking.holdExtensions) : MAX_EXTENSIONS - booking.holdExtensions }}
        ad={{
          side: area.side,
          area,
          labels: booking.positions.map((p) => p.label),
          size: booking.size,
          priceCents: booking.priceCents,
        }}
        dimensions={booking.productModel === "square_v1" ? { width: 9, height: 6 } : undefined}
        otherSlots={otherSlots}
        initialArtwork={artwork}
        actions={{
          requestUpload: requestArtworkUpload,
          finalizeUpload: finalizeArtworkUpload,
          saveLayout: saveArtworkLayout,
          extendHold: extendCurrentHold,
        }}
      />
    </div>
  );
}
