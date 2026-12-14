import { SizeDiagram } from "./postcard-illustration";
import {
  ADVERTISED_BACK_DIMENSIONS,
  ADVERTISED_BACK_PRICE_LABEL,
  ADVERTISED_FRONT_DIMENSIONS,
  ADVERTISED_PRICE_LABEL,
} from "@/lib/marketing-content";

const placements = [
  { side: "front", label: "Front", count: 6, price: ADVERTISED_PRICE_LABEL, dimensions: ADVERTISED_FRONT_DIMENSIONS },
  { side: "back", label: "Back", count: 4, price: ADVERTISED_BACK_PRICE_LABEL, dimensions: ADVERTISED_BACK_DIMENSIONS },
] as const;

export function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={`size-4 shrink-0 ${down ? "rotate-90" : ""}`}>
      <path d="M3 10h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PriceComparison() {
  return (
    <dl className="grid grid-cols-2 divide-x divide-line-strong">
      {placements.map(({ side, label, count, price, dimensions }) => (
        <div key={side} className="grid justify-items-center gap-y-1 text-center lg:grid-cols-[auto_auto] lg:items-center lg:justify-center lg:justify-items-start lg:gap-x-5 lg:text-left">
          <dt className="contents">
            <SizeDiagram side={side} className="mb-2 w-16 lg:row-span-3 lg:mb-0 lg:w-20" />
            <span className="text-sm font-medium">{label} <span className="font-normal text-muted">· {count} spaces</span></span>
          </dt>
          <dd className="font-display text-3xl font-medium leading-none tracking-tight lg:text-4xl">{price}</dd>
          <dd className="text-xs text-muted">{dimensions}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <details name="advertising-faq" className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 font-medium hover:text-accent [&::-webkit-details-marker]:hidden">
        {q}
        <span aria-hidden="true" className="text-xl font-normal text-accent transition-transform group-open:rotate-45">+</span>
      </summary>
      <p className="max-w-prose pb-4 text-sm leading-relaxed text-muted">{a}</p>
    </details>
  );
}
