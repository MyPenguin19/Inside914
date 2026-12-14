"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeAreaPosition } from "@/app/book/cart/actions";
import { PostcardSide } from "@/components/postcard/postcard-side";
import { Button, ButtonLink } from "@/components/ui/button";
import type { ReactNode } from "react";
import type { CatalogSlot } from "@/lib/booking/selection";
import { formatPrice } from "@/lib/format";

type Props = {
  bookingId: string; currentSlotId: string; slots: CatalogSlot[];
  layoutKey?: string | null; zoneName: string; priceCents: number; frontPriceCents: number; backPriceCents: number;
  timer: ReactNode; changesOpen: boolean;
};
export function ChangeAdSpace({ bookingId, currentSlotId, slots, layoutKey, zoneName, priceCents, frontPriceCents, backPriceCents, timer, changesOpen }: Props) {
  const [selected, setSelected] = useState(currentSlotId);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const current = slots.find(s => s.id === currentSlotId)!;
  const next = slots.find(s => s.id === selected);
  const canSave = changesOpen && !pending && selected !== currentSlotId && !!next?.available;
  function save() {
    if (!canSave) return;
    start(async () => {
      setMessage("");
      try {
        const result = await changeAreaPosition({ bookingId, currentSlotId, slotId: selected });
        if (result.ok) {
          router.push("/book/artwork?space=changed");
        } else {
          setMessage(result.message);
          setSelected(currentSlotId);
          router.refresh();
        }
      } catch {
        setMessage("Connection interrupted. Review your current space before trying again.");
      }
    });
  }
  return <div className="mx-auto max-w-5xl space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="public-title">Change ad space</h1>
      {timer}
    </header>
    <div>
      <p className="font-medium">{zoneName} · {current.side === "front" ? "Front" : "Back"} · {current.label} · {formatPrice(priceCents)}</p>
      <p className="text-sm text-muted">Your current space stays held until you save. Your artwork and other areas stay the same.</p>
    </div>
    {!changesOpen && <p role="status">This campaign is not accepting space changes right now.</p>}
    <div className="grid gap-5 md:grid-cols-2">
      {(["front", "back"] as const).map(side => <PostcardSide compact showDimensions key={side} side={side} layoutKey={layoutKey}
        dimensions={{ width: 9, height: 6 }} priceCents={side === "back" ? backPriceCents : frontPriceCents}
        views={slots.filter(s => s.side === side).map(slot => ({ slot, selected: selected === slot.id,
          selectable: changesOpen && !pending && (slot.available || slot.id === currentSlotId),
          note: slot.id === currentSlotId ? "Current" : slot.available ? "Available" : "Unavailable" }))}
        onSelect={id => { if (!pending && changesOpen && slots.some(s => s.id === id && (s.available || id === currentSlotId))) { setSelected(id); setMessage(""); } }} />)}
    </div>
    <section aria-label="Save ad space" aria-busy={pending} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <p aria-live="polite">{selected === currentSlotId ? "Select a new space above." : `New space: ${next?.side === "front" ? "Front" : "Back"} · ${next?.label} · ${formatPrice(next?.side === "back" ? backPriceCents : frontPriceCents)}`}</p>
      <div className="flex flex-wrap gap-3">
        <Button disabled={!canSave} onClick={save}>{pending ? "Changing your space…" : "Save new space"}</Button>
        {!pending && <ButtonLink href="/book/cart" variant="quiet">Keep current space</ButtonLink>}
      </div>
      {message && <p role="alert">{message} <a className="underline" href="/book/cart">Review your areas</a></p>}
    </section>
  </div>;
}
