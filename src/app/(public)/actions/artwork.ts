"use server";

import { cookies } from "next/headers";
import {
  extendHold,
  finalizeUpload,
  requestUpload,
  saveLayout,
  type ArtworkFailure,
  type ArtworkView,
  type ExtendFailure,
} from "@/lib/artwork/service";
import { CART_COOKIE, ownedCart } from "@/lib/booking/cart";
import { getHeldBooking } from "@/lib/booking/held-booking";
import { HOLD_COOKIE } from "@/lib/booking/place-hold";
import { createAdminClient } from "@/lib/supabase/admin";

// Thin wrappers: read the hold cookie, run the service, and never leak internal errors.

async function artworkHold() {
  const jar = await cookies();
  const token = jar.get(HOLD_COOKIE)?.value;
  const admin = createAdminClient();
  const held = token ? await getHeldBooking(admin,token) : null;
  if (held?.productModel === "square_v1") {
    const cart = await ownedCart(admin,jar.get(CART_COOKIE)?.value);
    if (!cart || !cart.members.some(b => b.id === held.id) || cart.members.some(b=>b.status!=="pending" || !b.holdExpiresAt || Date.parse(b.holdExpiresAt)<=Date.now())) return undefined;
    // The payment page still checks the cart and requires explicit confirmation.
    return { token, reviewAfterSave: cart.members.length === 1 && held.paymentFlow === "manual_invoice" };
  }
  return { token, reviewAfterSave: false };
}

async function guarded<T>(label: string, run: () => Promise<T>): Promise<T | { ok: false; reason: "error" }> {
  try {
    return await run();
  } catch (error) {
    console.error(`${label} failed`, error);
    return { ok: false, reason: "error" };
  }
}

export type UploadTicket = { ok: true; artworkId: string; uploadUrl: string } | { ok: false; reason: ArtworkFailure };
export type FinalizeResult = { ok: true; artwork: ArtworkView } | { ok: false; reason: ArtworkFailure };
export type SimpleResult = { ok: true; reviewAfterSave?: boolean } | { ok: false; reason: ArtworkFailure };
export type ExtendResult = { ok: true; expiresAt: string } | { ok: false; reason: ExtendFailure };

export async function requestArtworkUpload(input: { byteSize: number }): Promise<UploadTicket> {
  return guarded("requestArtworkUpload", async () => requestUpload(createAdminClient(), (await artworkHold())?.token, input));
}

export async function finalizeArtworkUpload(input: { artworkId: string }): Promise<FinalizeResult> {
  return guarded("finalizeArtworkUpload", async () => finalizeUpload(createAdminClient(), (await artworkHold())?.token, input));
}

export async function saveArtworkLayout(input: {
  artworkId: string;
  crop: { x: number; y: number; width: number; height: number };
  zoom: number;
  cropApproved?: boolean;
}): Promise<SimpleResult> {
  return guarded("saveArtworkLayout", async () => {
    const admin = createAdminClient();
    const hold = await artworkHold();
    const result = await saveLayout(admin, hold?.token, input);
    return result.ok && hold?.reviewAfterSave ? { ok: true as const, reviewAfterSave: true } : result;
  });
}

export async function extendCurrentHold(): Promise<ExtendResult> {
  return guarded("extendCurrentHold", async () => extendHold(createAdminClient(), (await artworkHold())?.token));
}
