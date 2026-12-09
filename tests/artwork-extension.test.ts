import { beforeEach, expect, test, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { HeldBooking } from "@/lib/booking/held-booking";
import { getHeldBooking } from "@/lib/booking/held-booking";
import { hashHoldToken } from "@/lib/booking/hold-token";
import { extendHold } from "@/lib/artwork/service";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/booking/held-booking", () => ({ getHeldBooking: vi.fn() }));
vi.mock("@/lib/artwork/validate-image", () => ({ validateImage: vi.fn() }));
const rpc = vi.fn();
const db = { rpc } as unknown as SupabaseClient<Database>;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHeldBooking).mockResolvedValue({ cartId: "cart" } as HeldBooking);
});

test.each([
  ["hold_unavailable", "no_hold"],
  ["hold_expired", "hold_expired"],
  ["extension_limit", "extension_limit"],
  ["extension_too_early", "extension_too_early"],
  ["campaign_deadline_reached", "campaign_deadline_reached"],
  ["database_unavailable", "error"],
])("cart extension reports %s accurately", async (message, reason) => {
  rpc.mockResolvedValue({ data: null, error: { code: "P0001", message } });
  expect(await extendHold(db, "private-token")).toEqual({ ok: false, reason });
  expect(rpc).toHaveBeenCalledWith("extend_cart_hold", { p_hash: hashHoldToken("private-token") });
});

test("cart extension returns the actual server deadline", async () => {
  const expiresAt = "2027-01-01T20:00:00.000Z";
  rpc.mockResolvedValue({ data: expiresAt, error: null });
  expect(await extendHold(db, "private-token")).toEqual({ ok: true, expiresAt });
});

test.each([
  ["INS05", "no_hold"], ["INS06", "hold_expired"],
  ["INS07", "extension_limit"], ["INS08", "extension_too_early"],
])("historical single holds keep the %s error mapping", async (code, reason) => {
  vi.mocked(getHeldBooking).mockResolvedValue({ cartId: null } as HeldBooking);
  rpc.mockResolvedValue({ data: null, error: { code } });
  expect(await extendHold(db, "private-token")).toEqual({ ok: false, reason });
  expect(rpc).toHaveBeenCalledWith("extend_hold", { p_token_hash: hashHoldToken("private-token") });
});
