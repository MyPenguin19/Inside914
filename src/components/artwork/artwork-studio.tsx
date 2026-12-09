"use client";

import { isLayoutV2, placementDimensions } from "@/lib/print/layouts";
import { containedPpi } from "@/lib/print/image-fit";
import { bookingSizeLabel, positionLabel } from "@/lib/booking/products";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type DragEvent } from "react";
import Cropper, { type Area, type Point, type Size } from "react-easy-crop";
import type { ExtendResult, FinalizeResult, SimpleResult, UploadTicket } from "@/app/(public)/actions/artwork";
import { CroppedImage } from "@/components/artwork/cropped-image";
import { PostcardPreview } from "@/components/artwork/postcard-preview";
import { formatCountdown, useHoldSecondsLeft } from "@/components/booking/hold-countdown";
import { inspectFile, uploadToSignedUrl } from "@/lib/artwork/browser-file";
import {
  cropKey,
  cropRemovesContent,
  roundCrop,
  isUsableCrop,
  formatMegabytes,
  MAX_UPLOAD_BYTES,
  MIN_IMAGE_PIXELS,
  resolutionLevel,
  type CropPixels,
  type SlotGeometry,
} from "@/lib/artwork/rules";
import type { ArtworkFailure, ArtworkView } from "@/lib/artwork/service";
import { formatDeadline, formatPrice } from "@/lib/format";
import { PRINT_SPEC } from "@/lib/print/spec";
import type { PostcardZone } from "@/components/postcard/postcard-side";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";

export type ArtworkActions = {
  requestUpload: (input: { byteSize: number }) => Promise<UploadTicket>;
  finalizeUpload: (input: { artworkId: string }) => Promise<FinalizeResult>;
  saveLayout: (input: { artworkId: string; crop: CropPixels; zoom: number; cropApproved?: boolean }) => Promise<SimpleResult>;
  extendHold: () => Promise<ExtendResult>;
};

type Props = {
  layoutKey?: string | null;
  dimensions?: { width: number; height: number };
  reservationMode?: boolean;
  hold: { expiresAt: string; extensionsLeft: number };
  ad: { side: "front" | "back"; area: SlotGeometry; labels: string[]; size: import("@/lib/booking/products").BookingSize; priceCents: number };
  otherSlots: SlotGeometry[];
  initialArtwork: ArtworkView | null;
  actions: ArtworkActions;
  nextHref?: string; // where the continue button goes
  restartHref?: string; // where to choose a position again after the hold ends
  zones?: PostcardZone[]; // printed non-ad areas for the preview
  upload?: typeof uploadToSignedUrl; // injectable for tests
  inspect?: typeof inspectFile;
};

type StudioImage = { id: string; src: string; width: number; height: number };
type Phase = "idle" | "checking" | "uploading" | "verifying" | "saving";
type Message = { tone: "error" | "info"; text: string };

const MAX_ZOOM = 4;
const EXTEND_WINDOW_SECONDS = 5 * 60;

const PROBLEM_TEXT: Record<ArtworkFailure | "interrupted", string> = {
  artwork_changed: "This area’s artwork changed in another window. Reload this page before replacing it. Your previous image is still saved.",
  crop_approval_required: "Please confirm the crop before saving, or choose Fit entire image.",
  empty: "That file is empty. Please choose another image.",
  too_large: `That file is larger than ${formatMegabytes(MAX_UPLOAD_BYTES)}. Please choose a smaller image.`,
  unsupported_type: "Please choose a JPG or PNG image. Other formats (like PDF or HEIC) aren't supported yet.",
  corrupt: "We couldn't open that image. It may be damaged, so try saving or exporting it again.",
  too_many_pixels: "That image exceeds 40 megapixels. Reduce its pixel dimensions and upload it again.",
  too_small: `That image is too small (under ${MIN_IMAGE_PIXELS} pixels on a side). Please use a larger image.`,
  upload_missing: "The upload didn't finish. Please try again.",
  interrupted: "The upload was interrupted, so nothing was saved. Check your connection and try again.",
  not_found: "Something went wrong with that upload. Please try again.",
  no_hold: "Your hold has ended. Please go back and choose your position again.",
  hold_expired: "Your hold has ended. Please go back and choose your position again.",
  invalid_input: "That didn't work. Please try again.",
  error: "Something went wrong on our side and your image wasn't saved. Please try again in a moment.",
};

export function ArtworkStudio({
  layoutKey,
  dimensions,
  reservationMode = false,
  hold,
  ad,
  otherSlots,
  initialArtwork,
  actions,
  nextHref = "/book/review",
  restartHref = "/areas",
  zones,
  upload = uploadToSignedUrl,
  inspect = inspectFile,
}: Props) {
  const router = useRouter();
  const canContain = isLayoutV2(layoutKey);
  const [cropping, setCropping] = useState(!canContain || !!(initialArtwork?.crop && cropRemovesContent(initialArtwork.crop, initialArtwork)));
  const [approvedCropKey, setApprovedCropKey] = useState<string | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const cropSize = useRef<Size | null>(null);
  const mediaSize = useRef<Size | null>(null);
  const [image, setImage] = useState<StudioImage | null>(
    initialArtwork
      ? { id: initialArtwork.id, src: initialArtwork.viewUrl, width: initialArtwork.width, height: initialArtwork.height }
      : null,
  );
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(initialArtwork?.zoom ?? 1);
  const [fillArea, setFillArea] = useState<CropPixels | null>(initialArtwork?.crop ?? null);
  const area = image && canContain && !cropping ? { x: 0, y: 0, width: image.width, height: image.height } : fillArea;
  const needsApproval = !!(canContain && image && area && cropRemovesContent(area, image));
  const cropApproved = !!area && approvedCropKey === cropKey(area);
  // Revoke only our temporary local preview; never alter the stored original.
  useEffect(() => () => { if (image?.src.startsWith("blob:")) URL.revokeObjectURL(image.src); }, [image?.src]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState<Message | null>(null);
  const [dragging, setDragging] = useState(false);
  const [expiresAt, setExpiresAt] = useState(hold.expiresAt);
  const [extensionsLeft, setExtensionsLeft] = useState(hold.extensionsLeft);
  const extensionPending = useRef(false);
  const [extending, setExtending] = useState(false);
  const [holdLost, setHoldLost] = useState(false);
  const secondsLeft = useHoldSecondsLeft(expiresAt);

  const [navigating, startNavigation] = useTransition();
  const busy = phase !== "idle" || navigating;
  const aspect = ad.area.width / ad.area.height;
  const safeX = `${(PRINT_SPEC.safeMarginInches / ad.area.width) * 100}%`;
  const safeY = `${(PRINT_SPEC.safeMarginInches / ad.area.height) * 100}%`;
  const ppi = area ? containedPpi(area, ad.area) : null;
  const quality = ppi === null ? null : resolutionLevel(ppi);

  function moveImage(dx: number, dy: number) {
    if (busy || !cropSize.current || !mediaSize.current) return;
    // Match the cropper's limits so buttons cannot move the image beyond its edges.
    const limitX = Math.max(0, (mediaSize.current.width * zoom - cropSize.current.width) / 2);
    const limitY = Math.max(0, (mediaSize.current.height * zoom - cropSize.current.height) / 2);
    setCrop(current => ({
      x: Math.max(-limitX, Math.min(limitX, current.x + dx)),
      y: Math.max(-limitY, Math.min(limitY, current.y + dy)),
    }));
  }

  function fail(reason: ArtworkFailure | "interrupted") {
    if (reason === "no_hold" || reason === "hold_expired") setHoldLost(true);
    setMessage({ tone: "error", text: PROBLEM_TEXT[reason] });
  }

  async function handleFile(file: File) {
    if (busy) return;
    setMessage(null);
    setPhase("checking");
    let previewUrl: string | undefined;
    try {
      const inspected = await inspect(file);
      if (!inspected.ok) return fail(inspected.problem);

      previewUrl = inspected.previewUrl;
      const ticket = await actions.requestUpload({ byteSize: file.size });
      if (!ticket.ok) return fail(ticket.reason);

      setPhase("uploading");
      setProgress(0);
      try {
        await upload(ticket.uploadUrl, file, inspected.type, { onProgress: setProgress });
      } catch {
        return fail("interrupted");
      }

      setPhase("verifying");
      const result = await actions.finalizeUpload({ artworkId: ticket.artworkId });
      if (!result.ok) return fail(result.reason);

      setImage({ id: result.artwork.id, src: inspected.previewUrl, width: result.artwork.width, height: result.artwork.height });
      previewUrl = undefined; // the image-state cleanup now owns this object URL
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setFillArea(null);
      setCropping(!canContain);
      setApprovedCropKey(null);
      setEditorKey(k => k + 1);
      setMessage({ tone: "info", text: "Image uploaded. Review it, then save to continue." });
    } catch {
      fail("error");
    } finally {
      setPhase("idle");
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function extend() {
    if (busy || extensionPending.current) return;
    extensionPending.current = true;
    setExtending(true);
    setMessage(null);
    try {
      const result = await actions.extendHold();
      if (result.ok) {
        setExpiresAt(result.expiresAt);
        setExtensionsLeft((n) => Math.max(0, n - 1));
        setMessage({ tone: "info", text: "Your hold has been extended. The timer shows your new deadline." });
      } else if (result.reason === "no_hold" || result.reason === "hold_expired") {
        fail("hold_expired");
      } else {
        setMessage({
          tone: "error",
          text:
            result.reason === "extension_limit"
              ? "You've used all your extra time for this hold."
              : result.reason === "extension_too_early"
                ? "You can add more time once there are 5 minutes or less left."
                : result.reason === "campaign_deadline_reached"
                  ? "Your hold already reaches the campaign deadline. Please finish before the timer ends."
                  : "We couldn't add more time just now. Please try again.",
        });
      }
    } catch {
      setMessage({ tone: "error", text: "Connection interrupted. Refresh to check your current deadline before trying again." });
    } finally {
      extensionPending.current = false;
      setExtending(false);
    }
  }

  async function continueToReview() {
    if (!image || !area || busy || (needsApproval && !cropApproved)) return;
    setPhase("saving");
    setMessage(null);
    try {
      const result = await actions.saveLayout({ artworkId: image.id, crop: roundCrop(area), zoom: cropping ? zoom : 1, cropApproved: needsApproval && cropApproved });
      if (!result.ok) return fail(result.reason);
      startNavigation(() => router.push(nextHref));
    } catch { fail("error"); }
    finally { setPhase("idle"); }
  }

  const onAreaChange = useCallback((_: Area, pixels: Area) => {
    const rounded = roundCrop(pixels);
    if (!isUsableCrop(rounded)) return;
    setFillArea(previous => previous && cropKey(previous) === cropKey(rounded) ? previous : rounded);
  }, []);
  function reset() {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setFillArea(null);
    setApprovedCropKey(null);
    setEditorKey(k => k + 1);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !busy) void handleFile(file);
  }

  const expiredNow = holdLost || secondsLeft === 0;
  const canExtend = !expiredNow && extensionsLeft > 0 && secondsLeft <= EXTEND_WINDOW_SECONDS;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
      <section aria-labelledby="studio-title" className="flex min-w-0 flex-col gap-3">
        <h2 id="studio-title" className="text-lg font-semibold">
          {image ? "Adjust your ad" : "Upload your ad"}
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
          <p>
            {reservationMode ? "Artwork changes close " : "Your position is held for "}
            <strong className="font-mono tabular-nums" suppressHydrationWarning>
              {reservationMode ? formatDeadline(expiresAt) : formatCountdown(secondsLeft)}
            </strong>
          </p>
          {canExtend && (
            <Button variant="secondary" onClick={extend} disabled={extending || busy}>
              {extending ? "Extending…" : "Need more time? Add 15 minutes"}
            </Button>
          )}
        </div>

        {expiredNow ? (
          <Notice tone="danger" role="alert">
            {reservationMode ? "The artwork deadline has passed." : "Your hold has ended, so this position may no longer be available."}{" "}
            <Link href={restartHref} className="font-medium underline">
              {reservationMode ? "Return to your reservation" : "Choose your position again"}
            </Link>
            .
          </Notice>
        ) : image ? (
          <div className="flex flex-col gap-3">
            {!cropping && area ? <div className="mx-auto w-full max-w-[520px] overflow-hidden rounded-xl ring-1 ring-inset ring-line" style={{aspectRatio:aspect}}>
              <CroppedImage src={image.src} imageWidth={image.width} imageHeight={image.height} crop={area} target={ad.area} alt="Full artwork fitted without stretching" />
            </div> : <>
            <div
              className="relative mx-auto w-full max-w-[520px] overflow-hidden rounded-xl ring-1 ring-inset ring-line bg-background-soft"
              style={{ aspectRatio: aspect }}
            >
              <Cropper
                key={`${image.id}:${editorKey}`}
                image={image.src}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                maxZoom={MAX_ZOOM}
                objectFit="cover"
                showGrid={false}
                onCropChange={value => { if (!busy) setCrop(value); }}
                onZoomChange={value => { if (!busy) setZoom(value); }}
                onCropAreaChange={onAreaChange}
                onCropComplete={onAreaChange}
                setMediaSize={size => { mediaSize.current = size; }}
                onCropSizeChange={size => { cropSize.current = size; }}
                initialCroppedAreaPixels={fillArea ?? undefined}
                cropperProps={{ role: "group", "aria-label": "Your ad. Drag to move it, or use the arrow keys." }}
                // Dashed inner line = the safe area: keep words and logos inside it.
                classes={{
                  cropAreaClassName:
                    "after:pointer-events-none after:absolute after:border after:border-dashed after:border-white/85 after:content-[''] after:left-[var(--safe-x)] after:right-[var(--safe-x)] after:top-[var(--safe-y)] after:bottom-[var(--safe-y)]",
                }}
                style={{ cropAreaStyle: { "--safe-x": safeX, "--safe-y": safeY } as React.CSSProperties }}
                keyboardStep={10}
              />
            </div>
            </>}
            {canContain && <div role="group" aria-label="Image fit" className="flex flex-wrap gap-2">
              <Button variant={cropping ? "secondary" : "primary"} aria-pressed={!cropping} disabled={busy} onClick={() => setCropping(false)}>Fit entire image</Button>
              <Button variant={cropping ? "primary" : "secondary"} aria-pressed={cropping} disabled={busy} onClick={() => setCropping(true)}>Fill space</Button>
            </div>}
            {cropping ? <>
              <p className="text-sm text-muted">Move the image with these buttons, drag it, or focus it and use the arrow keys. Keep words and logos inside the dashed line.</p>
              <div role="group" aria-label="Image position" className="flex flex-wrap gap-2">
                <Button variant="secondary" aria-label="Move image left" disabled={busy} onClick={() => moveImage(-10, 0)}>←</Button>
                <Button variant="secondary" aria-label="Move image right" disabled={busy} onClick={() => moveImage(10, 0)}>→</Button>
                <Button variant="secondary" aria-label="Move image up" disabled={busy} onClick={() => moveImage(0, -10)}>↑</Button>
                <Button variant="secondary" aria-label="Move image down" disabled={busy} onClick={() => moveImage(0, 10)}>↓</Button>
              </div>
              <label className="flex min-w-0 items-center gap-3 text-sm">Zoom
                <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={zoom} disabled={busy}
                  onChange={e => setZoom(Number(e.target.value))} className="h-11 min-w-0 flex-1 accent-[var(--accent)]"
                  aria-valuetext={`${Math.round(zoom * 100)} percent`} />
              </label>
            </> : <p className="text-xs text-muted">The whole image is centered. Neutral margins preserve its shape.</p>}
            {needsApproval && <label className="flex items-start gap-2 text-sm"><input type="checkbox" disabled={busy} checked={cropApproved}
              onChange={e => setApprovedCropKey(e.target.checked && area ? cropKey(area) : null)} className="mt-1" />
              I approve this crop. My text, logo and contact details are visible.
            </label>}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={reset} disabled={busy}>
                Reset
              </Button>
              <Button variant="secondary" onClick={() => fileInput.current?.click()} disabled={busy}>
                Replace image
              </Button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-colors ${
              dragging ? "border-accent bg-accent-soft" : "border-line-strong bg-surface"
            }`}
          >
            <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-2xl text-accent">
              ↑
            </span>
            <p className="text-base font-medium">Drag your ad image here, or</p>
            <Button size="lg" onClick={() => fileInput.current?.click()} disabled={busy}>
              Choose an image
            </Button>
            <p className="max-w-sm text-xs text-muted">
              JPG or PNG, up to {formatMegabytes(MAX_UPLOAD_BYTES)}. Use the largest, sharpest version you have; you can
              adjust it next.
            </p>
          </div>
        )}

        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png"
          className="sr-only"
          tabIndex={-1}
          disabled={busy}
          aria-label="Ad image file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />

        <div aria-live="polite" className="min-h-6 text-sm">
          {phase === "checking" && <p>Checking your image…</p>}
          {phase === "uploading" && (
            <div className="flex items-center gap-3">
              <progress max={1} value={progress} className="h-2 flex-1 accent-[var(--accent)]" aria-label="Upload progress" />
              <span className="w-12 tabular-nums">{Math.round(progress * 100)}%</span>
            </div>
          )}
          {phase === "verifying" && <p>Almost done: checking your image…</p>}
          {phase === "saving" && <p>Saving…</p>}
          {message && phase === "idle" && (
            <Notice tone={message.tone === "error" ? "danger" : "success"} role={message.tone === "error" ? "alert" : undefined}>
              {message.text}
            </Notice>
          )}
        </div>
      </section>

      <aside aria-labelledby="preview-title" className="flex flex-col gap-3 lg:sticky lg:top-20 lg:self-start">
        <h2 id="preview-title" className="text-lg font-semibold">
          Preview
        </h2>
        {/* Sized so the whole card, the quality note and Continue fit on screen together. */}
        <div className="mx-auto w-full max-w-[260px] sm:max-w-[300px] lg:max-w-[300px]">
          <PostcardPreview layoutKey={layoutKey} dimensions={dimensions} side={ad.side} otherSlots={otherSlots} area={ad.area} zones={zones}>
            {image && area ? (
              <CroppedImage target={ad.area} src={image.src} imageWidth={image.width} imageHeight={image.height} crop={area} alt="Your ad as it will sit on the postcard" />
            ) : (
              <div className="flex h-full items-center justify-center bg-accent-soft p-2 text-center text-xs text-accent">Your ad</div>
            )}
          </PostcardPreview>
        </div>
        <p className="text-sm">Printed size: {placementDimensions(ad.area)}.</p>
        <QualityNote ppi={ppi} level={quality} />
        {image && <p className="text-xs text-muted">Original image: {image.width} × {image.height} pixels.</p>}
        <p className="text-xs text-muted">
          Keep important words and logos inside the dashed line. This is a{" "}
          <strong className="font-medium text-foreground">provisional preview</strong>, not a print proof: final sizes
          and margins will be confirmed with our printer.
        </p>
        <div className="rounded-2xl border border-line bg-surface p-4 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <p>
              {positionLabel(ad.size, ad.labels.map(label => ({ label, side: ad.side })))} · {bookingSizeLabel(ad.size)}
            </p>
            <p className="font-display text-2xl font-medium">{formatPrice(ad.priceCents)}</p>
          </div>
          <Button size="lg" onClick={continueToReview} disabled={!image || !area || busy || expiredNow || (needsApproval && !cropApproved)} className="mt-3 w-full">
            {phase === "saving" ? "Saving artwork…" : navigating ? "Opening your areas…" : "Save artwork and continue"}
          </Button>
          {!image && <p className="mt-2 text-center text-xs text-muted">Add an image to continue.</p>}
        </div>
      </aside>
    </div>
  );
}

export function QualityNote({ ppi, level }: { ppi: number | null; level: ReturnType<typeof resolutionLevel> | null }) {
  if (ppi === null || level === null) return null;
  if (level === "good") {
    return <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm text-accent">Good quality — Your image looks sharp enough for printing.</p>;
  }
  return (
    <p role="status" className="rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning">
      {level === "poor"
        ? "Low quality — This image may print blurry. Please upload a higher-resolution version."
        : "Moderate quality — This image may look slightly soft in print. A larger version is recommended."}
    </p>
  );
}
