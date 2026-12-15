import { SizeDiagram } from "./postcard-illustration";
import {
  ADVERTISED_BACK_DIMENSIONS,
  ADVERTISED_BACK_PRICE_LABEL,
  ADVERTISED_FRONT_DIMENSIONS,
  ADVERTISED_PRICE_LABEL,
  CAMPAIGN_STEPS,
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

// Small paper illustrations accompany the four steps in booking order.
const stepIllustrations = [
  <g key="areas">
    <path fill="currentColor" d="M4 16 24 9l24 7 20-7v32l-20 7-24-7-20 7z" />
    <path fill="var(--line)" d="M24 9v32l24 7V16z" />
    <path d="M5 36 24 23l24 13 19-11M12 14l12 9m24 13 9 8" fill="none" stroke="var(--surface)" strokeWidth="2.5" />
    <path fill="var(--accent)" d="M36 34S24 21 24 14a12 12 0 1 1 24 0c0 7-12 20-12 20" />
    <circle cx="36" cy="14" r="4.5" fill="currentColor" />
  </g>,
  <g key="details">
    <path fill="currentColor" d="M4 5h64v42H4z" />
    <path fill="var(--accent)" d="M4 5h64v7H4z" />
    <g fill="var(--foreground)">
      <circle cx="21" cy="24" r="5.5" />
      <path d="M11 40a10 9 0 0 1 20 0zM37 21h23v3H37z" />
      <path opacity=".5" d="M37 29h23v2H37zm0 7h16v2H37z" />
    </g>
  </g>,
  <g key="artwork">
    <path fill="currentColor" d="M10 8h52v36H10z" />
    <circle cx="47" cy="19" r="6" fill="var(--accent)" />
    <path fill="var(--line-strong)" d="m27 40 17-15 14 12v3z" />
    <path fill="var(--foreground)" d="m14 40 14-19 17 19z" />
    <path d="M4 14V3h12m40 0h12v11m0 24v11H56m-40 0H4V38" fill="none" stroke="currentColor" strokeWidth="2" />
  </g>,
  <g key="confirm">
    <path fill="var(--line-strong)" d="M4 20 36 1l32 19v29H4z" />
    <path fill="var(--surface)" d="M14 6h44v36H14z" />
    <path d="m28 18 6 6 11-12" stroke="var(--accent)" strokeWidth="4" fill="none" />
    <path fill="var(--line)" d="m4 20 32 19 32-19v29H4z" />
    <path fill="currentColor" d="m4 49 32-19 32 19z" />
  </g>,
];

export function CampaignSteps({ detailed = false }: { detailed?: boolean }) {
  const Heading = detailed ? "h2" : "h3";
  return (
    <ol className={detailed ? "process-list process-detail rate-band" : "process-list"}>
      {CAMPAIGN_STEPS.map((step, i) => (
        <li key={step.title}>
          <svg viewBox="0 0 72 52" aria-hidden="true">{stepIllustrations[i]}</svg>
          <div>
            <span className="process-number">Step {String(i + 1).padStart(2, "0")}</span>
            <Heading>{detailed ? step.title : step.shortTitle}</Heading>
            <p>{detailed ? step.detail : step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function PriceComparison() {
  return (
    <dl className="rate-table">
      {placements.map(({ side, label, count, price, dimensions }) => (
        <div key={side}>
          <dt>
            <SizeDiagram side={side} className="rate-diagram" />
            <span>{label} · {count} spaces</span>
          </dt>
          <dd className="rate-price">{price}</dd>
          <dd className="rate-size">{dimensions}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <details name="advertising-faq" className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-2 font-medium hover:text-accent [&::-webkit-details-marker]:hidden">
        {q}
        <span aria-hidden="true" className="text-xl font-normal text-accent transition-transform group-open:rotate-45">+</span>
      </summary>
      <p className="max-w-prose pb-4 text-sm leading-relaxed text-muted">{a}</p>
    </details>
  );
}
