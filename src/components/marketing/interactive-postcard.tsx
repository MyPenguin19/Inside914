"use client";

import { useId, useState, type ReactNode } from "react";
import { ADVERTISED_FRONT_DIMENSIONS, ADVERTISED_BACK_DIMENSIONS } from "@/lib/marketing-content";

/** Only the flip control needs client state; the two sample faces render on the server. */
export function InteractivePostcard({ front, back }: { front: ReactNode; back: ReactNode }) {
  const [showBack, setShowBack] = useState(false);
  const postcardId = useId();

  return (
    <figure aria-label="Interactive sample card" className="postcard-sample">
      <div id={postcardId} className="sample-stage">
        <div
          className="grid transition-transform duration-200 ease-out [transform-style:preserve-3d] motion-reduce:transition-none"
          style={{ transform: showBack ? "rotateY(180deg)" : "rotateY(0deg)" }}
        >
          <div aria-hidden={showBack} inert={showBack} className="min-w-0 [backface-visibility:hidden] [grid-area:1/1]">
            {front}
          </div>
          <div aria-hidden={!showBack} inert={!showBack} className="min-w-0 [backface-visibility:hidden] [grid-area:1/1] [transform:rotateY(180deg)]">
            {back}
          </div>
        </div>
      </div>
      <figcaption>
        <p aria-live="polite" aria-atomic="true">
          <strong>Sample · {showBack ? "Back" : "Front"}</strong>
          <span>
            <span className="max-[440px]:sr-only">{showBack ? "4 spaces" : "6 spaces"} · </span>
            {showBack ? ADVERTISED_BACK_DIMENSIONS : ADVERTISED_FRONT_DIMENSIONS} each
          </span>
        </p>
        <button type="button" aria-controls={postcardId} aria-pressed={showBack} onClick={() => setShowBack(current => !current)}>
          <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65">
            <path d="M3 9V4h18v5M3 15v5h18v-5M12 9C6 9 1 10.3 1 12s5 3 11 3 11-1.3 11-3c0-1.2-2-2-5-2.5M9 12l3-3-3-3" />
          </svg>
          {showBack ? "View front" : "Flip postcard"}
        </button>
      </figcaption>
    </figure>
  );
}
