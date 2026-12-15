"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BookingSteps } from "./booking-steps";
import { PostcardSide } from "@/components/postcard/postcard-side";
import { REGIONS } from "@/lib/catalog/regions";
import type { EditionCatalog } from "@/lib/catalog/queries";
import { placementPrice } from "@/lib/booking/placement-price";
import { formatDeadline, formatIssueMonth, formatPrice } from "@/lib/format";
import { WestchesterMap } from "./westchester-map";
import { AREA_GUIDE } from "./westchester-map-data";
import { holdAreas } from "@/app/book/cart/actions";
import { CHECKOUT_CLOSED_MESSAGE } from "@/lib/checkout/messages";
export type CategoryCatalog = { editions: EditionCatalog[] };
export function CategoryZoneSelector({ editions,checkoutOpen,invitation,invitationUnavailable=false }: CategoryCatalog & {checkoutOpen:boolean;invitation?:{editionId:string;slotId:string};invitationUnavailable?:boolean}) {
  const [selected, setSelected] = useState<string[]>(invitation?[invitation.editionId]:[]);
  const [positions, setPositions] = useState<Record<string, string>>(invitation?{[invitation.editionId]:invitation.slotId}:{});
  const [step, setStep] = useState<1 | 2>(1);
  const [activeArea, setActiveArea] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  // Catalogs arrive in issue order. Keep an explicit choice (including an
  // invitation) only while it is open. Never silently move it to a new month.
  const mapAreas = REGIONS.map(region => {
    const issues = editions.filter(e => e.zoneSlug === region.slug);
    const open = issues.filter(e => e.bookable && e.availableUnits > 0);
    const choice = open.find(e => selected.includes(e.id));
    const edition = choice ?? open[0] ?? issues[0];
    return {
      slug: region.slug, edition, selected: !!choice, available: !!open.length && !pending,
      status: !edition || !edition.bookable ? "Not open" : !open.length ? "Full" : checkoutOpen ? "Available" : "Preview only",
    };
  });
  const chosen = mapAreas.flatMap(area => area.selected ? [area.edition] : []);
  const noneOpen = !pending && !mapAreas.some(area => area.available);
  const selectionChanged = chosen.length !== selected.length;
  const priceRange = chosen.reduce(([low, high], e) => {
    const selectedSlot = e.slots.find(s => s.id === positions[e.id] && s.available);
    const prices = selectedSlot ? [placementPrice(e, selectedSlot.side)] : e.slots.filter(s => s.available).map(s => placementPrice(e, s.side));
    return [low + (prices.length ? Math.min(...prices) : 0), high + Math.max(...prices, 0)];
  }, [0, 0]);
  const hasPosition = (e: EditionCatalog) => e.bookable && e.slots.some(s => s.id === positions[e.id] && s.available);
  const positionsReady = chosen.length > 0 && chosen.every(hasPosition);
  const currentArea = chosen.find(e => e.id === activeArea) ?? chosen[0];
  const nextArea = chosen.find(e => e.id !== currentArea?.id && !hasPosition(e));
  function focusStep() {
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      if (window.scrollY) window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  const toggleArea = (slug: (typeof REGIONS)[number]["slug"]) => {
    const area = mapAreas.find(a => a.slug === slug);
    if (!area?.available) return;
    const other = chosen.filter(e => e.zoneSlug !== slug).map(e => e.id);
    setSelected(area.selected ? other : [...other, area.edition.id]);
  };
  return <div className={step === 1 ? "grid items-start gap-5 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-x-10" : "grid gap-5"}>
    <div className="col-span-full space-y-3">
      {invitation && !selectionChanged && <p role="status" className="rounded-xl border border-line p-4">Your invited area and position are selected. Review them and continue below. Nothing is reserved until checkout is completed.</p>}
      {invitationUnavailable&&<p role="status" className="rounded-xl border border-line p-4">This invitation expired or its position is no longer available. Choose another open area and position below.</p>}
      {selectionChanged && <p role="alert">An area you selected is no longer available. Review your areas before continuing.</p>}
      <BookingSteps current={1} />
      <div className="flex flex-wrap items-center justify-between gap-x-4 pt-2">
        <h1 ref={headingRef} tabIndex={-1} className="public-title outline-none">
          {step === 1 ? "Choose your areas." : "Choose your ad space"}
        </h1>
        {step === 2 && <button type="button" className="content-link min-h-11 text-sm" disabled={pending}
          onClick={() => { setSelected(chosen.map(e => e.id)); setStep(1); setMessage(""); focusStep(); }}>Change areas</button>}
      </div>
    </div>
    {step === 1 ? <fieldset className="min-w-0 divide-y divide-line border-y border-line lg:col-start-2">
      <legend className="sr-only">Select one or more areas</legend>
      {REGIONS.map((region, i) => {
        const area = mapAreas[i];
        const e = area.edition;
        return (
          <label key={region.slug} className={`flex items-start gap-3 px-2 py-3 ${area.selected ? "bg-accent-soft" : ""} ${area.available ? "cursor-pointer hover:bg-accent-soft" : "cursor-not-allowed text-muted"}`}>
            <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-accent" disabled={!area.available} checked={area.selected} onChange={() => toggleArea(region.slug)} />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="font-semibold">{region.name}</span>
                <span className={`text-sm font-medium ${area.available ? "text-accent" : "text-muted"} ${area.status === "Available" && !area.selected ? "max-sm:sr-only" : ""}`}>{area.selected ? "Selected" : area.status}</span>
              </span>
              <span className="block text-pretty text-sm text-muted">
                {AREA_GUIDE[region.slug].municipalities.map(town => town.name).join(", ")}
              </span>
              {e && <span className="mt-1 block text-sm">{formatPrice(placementPrice(e, "front"))} front · {formatPrice(placementPrice(e, "back"))} back</span>}
            </span>
          </label>
        );
      })}
    </fieldset> : <div className="min-w-0 space-y-4">
      {chosen.length > 1 && <nav aria-label="Your selected areas" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {chosen.map(e => <button key={e.id} type="button" disabled={pending}
          aria-label={`Choose position for ${e.zoneName} ${hasPosition(e) ? `✓ ${e.slots.find(s => s.id === positions[e.id])?.label}` : "Choose a position"}`} aria-pressed={currentArea?.id === e.id}
          onClick={() => setActiveArea(e.id)}
          className={`min-h-11 rounded-lg border px-2 py-2 text-left text-xs sm:px-4 sm:text-sm ${currentArea?.id === e.id ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}>
          <span className="block font-medium">{e.zoneName}{" "}</span>
          <span className="text-muted">{hasPosition(e) ? `✓ ${e.slots.find(s => s.id === positions[e.id])?.label}` : "Choose a position"}</span>
        </button>)}
      </nav>}
      {currentArea && <section data-campaign-id={currentArea.id} data-layout-key={currentArea.layoutTemplate} aria-label={currentArea.zoneName} className="space-y-3">
        {chosen.length === 1 && <h2 className="font-semibold">{currentArea.zoneName}</h2>}
        <p className="text-sm text-muted">{formatIssueMonth(currentArea.issueMonth)} postcard · Reserve by {formatDeadline(currentArea.artworkDeadline)}</p>
        <div className="grid gap-5 md:grid-cols-2">{(["front", "back"] as const).map(side => <PostcardSide
          compact showDimensions layoutKey={currentArea.layoutTemplate} key={side} side={side}
          dimensions={{ width: 9, height: 6 }} priceCents={placementPrice(currentArea, side)}
          views={currentArea.slots.filter(s => s.side === side).map(slot => ({
            slot, selected: positions[currentArea.id] === slot.id, selectable: slot.available && !pending,
            note: slot.available ? "Available" : "Unavailable",
          }))}
          onSelect={slotId => { if (!pending) setPositions(previous => ({ ...previous, [currentArea.id]: slotId })); }} />)}</div>
      </section>}
    </div>}
    <section aria-label="Selection and next step" className={step === 1 ? "space-y-3 lg:col-start-2" : "space-y-3 border-t border-line pt-4"}>
      {!checkoutOpen && <p role="status">{CHECKOUT_CLOSED_MESSAGE}</p>}
      {noneOpen && checkoutOpen && step === 1 ? <p role="status">No spots are open right now. <Link className="content-link" href="/contact">Ask about the next postcard</Link>.</p> :
      <div className={step === 1 ? "grid gap-3" : "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"}>
      <div aria-live="polite" className="space-y-1">
        <p className="text-sm font-semibold sm:text-base">
          {step === 2 && chosen.length === 1 && hasPosition(currentArea)
            ? `Selected: ${currentArea.slots.find(s => s.id === positions[currentArea.id])?.label}.`
            : chosen.length ? `${chosen.length} ${chosen.length === 1 ? "area" : "areas"}` : "Choose an area to get started"}
          {" · "}<span className="inline-block text-accent">Due today: $0</span>
        </p>
        {chosen.length > 0 && <p className="text-sm">{chosen.length === 1 ? "Total if this campaign fills" : chosen.length === 2 ? "Total if both campaigns fill" : "Total if all selected campaigns fill"}: {formatPrice(priceRange[0])}{priceRange[0] !== priceRange[1] ? `–${formatPrice(priceRange[1])} (choose positions)` : ""}</p>}
        {step === 1 && <p className="text-sm text-muted">No card required. We’ll email a payment link once a postcard has 10 businesses.</p>}
      </div>
      {step === 1 ? <Button disabled={!chosen.length} onClick={() => { setSelected(chosen.map(e => e.id)); setStep(2); setMessage(""); focusStep(); }}>{checkoutOpen ? "Continue with selected areas" : "Preview selected areas"}</Button> :
        currentArea && hasPosition(currentArea) && nextArea ? <Button onClick={() => { setActiveArea(nextArea.id); focusStep(); }}>Next: {nextArea.zoneName}</Button> :
        <Button disabled={!checkoutOpen || !positionsReady || pending || selectionChanged} onClick={() => {
          if (!checkoutOpen || !positionsReady || pending || selectionChanged) return;
          start(async () => {
            setMessage("");
            try {
              const result = await holdAreas({ selections: chosen.map(e => ({ editionId: e.id, slotId: positions[e.id] })) });
              if (result.ok) start(() => router.push("/book/cart/details"));
              else { setMessage(result.message ?? "Please try again."); setPositions({}); router.refresh(); }
            } catch {
              setMessage("Connection interrupted. Your selection is still here. Check your held areas or try again.");
            }
          });
        }}>{!checkoutOpen ? "Reservations not open yet" : pending ? "Holding your positions…" : "Continue to business details"}</Button>}
      </div>}
      {message && <div className="text-sm">
        <p role="alert">{message}</p>
        {message.startsWith("Connection interrupted") && <Link href="/book/cart" className="content-link">Check held areas</Link>}
      </div>}
    </section>
    {step === 1 && <div className="lg:col-start-1 lg:row-start-2 lg:row-span-2"><WestchesterMap areas={mapAreas} onToggle={toggleArea} /></div>}
  </div>;
}
