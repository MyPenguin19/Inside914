import { POSTCARD_LAYOUT_V2, regionToTrim } from "@/lib/print/layouts";
import { boxStyle } from "@/components/postcard/postcard-side";
import { BrandMark } from "@/components/brand-mark";
import { InteractivePostcard } from "@/components/marketing/interactive-postcard";
import { SampleArt } from "./sample-art";

const front = POSTCARD_LAYOUT_V2.paidSlots.filter(s => s.side === "front").map(r => regionToTrim(POSTCARD_LAYOUT_V2, r));
const back = POSTCARD_LAYOUT_V2.paidSlots.filter(s => s.side === "back").map(r => regionToTrim(POSTCARD_LAYOUT_V2, r));
const house = regionToTrim(POSTCARD_LAYOUT_V2, POSTCARD_LAYOUT_V2.housePanel);
const postalWithBleed = regionToTrim(POSTCARD_LAYOUT_V2, POSTCARD_LAYOUT_V2.postal);
// The mailing region includes bleed; the sample shows the finished, trimmed card.
const postal = {
  ...postalWithBleed,
  width: Math.min(postalWithBleed.width, POSTCARD_LAYOUT_V2.trim.width - postalWithBleed.x),
  height: Math.min(postalWithBleed.height, POSTCARD_LAYOUT_V2.trim.height - postalWithBleed.y),
};

// Both sample faces use the same physical layout as booking/export.
export function PostcardIllustration() {
  return <InteractivePostcard front={<SampleFace side="front" />} back={<SampleFace side="back" />} />;
}

function SampleFace({ side }: { side: "front" | "back" }) {
  const slots = side === "front" ? front : back;
  return (
    <div className="print-sheet">
      <div
        role="img"
        aria-label={side === "front" ? "Front of the sample postcard: six advertising spaces" : "Back of the sample postcard: four advertising spaces, an Inside914 panel and a mailing panel"}
        className="relative overflow-hidden [container-type:inline-size]"
        style={{ aspectRatio: `${POSTCARD_LAYOUT_V2.trim.width} / ${POSTCARD_LAYOUT_V2.trim.height}` }}
      >
        {slots.map((slot, i) => (
          <div key={slot.label} data-sample-slot={slot.label} className="absolute" style={boxStyle(slot, POSTCARD_LAYOUT_V2.trim)}>
            <SampleArt side={side} index={i} />
          </div>
        ))}
        {side === "back" && (
          <>
            <div data-sample-region="house" className="absolute flex flex-col justify-between bg-background-soft p-[3%]" style={boxStyle(house, POSTCARD_LAYOUT_V2.trim)}>
              <BrandMark className="text-[4cqw]" />
              <span className="text-[2.6cqw] leading-snug text-accent">Westchester County<br />New York</span>
              <span className="text-[1.8cqw] uppercase tracking-wider text-accent">Inside914 panel</span>
            </div>
            <div data-sample-region="postal" className="absolute flex flex-col justify-between border border-dashed border-line-strong bg-surface p-[3%]" style={boxStyle(postal, POSTCARD_LAYOUT_V2.trim)}>
              <div className="flex items-start justify-between gap-[2cqw]">
                <span className="text-[2.2cqw] font-medium text-muted">Mailing panel</span>
                <span className="flex h-[9cqw] w-[7cqw] shrink-0 items-center justify-center border border-line-strong bg-background-soft text-[1.7cqw] text-muted">Postage</span>
              </div>
              <div className="space-y-[1.5cqw]">
                <span className="block h-[0.7cqw] w-4/5 bg-line" />
                <span className="block h-[0.7cqw] w-3/5 bg-line" />
                <span className="block h-[0.7cqw] w-2/3 bg-line" />
              </div>
              <span className="text-[1.8cqw] uppercase tracking-wider text-muted">Reserved for mailing</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
export function SizeDiagram({ side = "front", className = "w-24" }: { side?: "front" | "back"; className?: string }) {
  const slots = side === "front" ? front : back;
  return (
    <div aria-hidden="true" className={`relative shrink-0 border border-background bg-paper ${className}`} style={{ aspectRatio: "9 / 6" }}>
      {slots.map((slot, i) => (
        <div key={slot.label} className={`absolute ${i === 1 ? "bg-accent" : "bg-reserved"}`} style={boxStyle(slot, POSTCARD_LAYOUT_V2.trim)} />
      ))}
      {side === "back" && (
        <>
          <div className="absolute bg-line-strong" style={boxStyle(house, POSTCARD_LAYOUT_V2.trim)} />
          <div className="absolute border border-dashed border-line-strong" style={boxStyle(postal, POSTCARD_LAYOUT_V2.trim)} />
        </>
      )}
    </div>
  );
}
