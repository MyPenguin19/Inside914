import { afterEach, expect, test, vi } from "vitest";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { loadHoldContext } from "@/lib/booking/hold-context";
import { getHeldBooking } from "@/lib/booking/held-booking";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({}) }));
vi.mock("@/lib/booking/held-booking", () => ({ getHeldBooking: vi.fn() }));
vi.mock("@/lib/booking/place-hold", () => ({ HOLD_COOKIE: "test-hold" }));
vi.mock("@/lib/artwork/service", () => ({ getArtwork: vi.fn() }));
vi.mock("@/lib/catalog/queries", () => ({ getEditionCatalog: vi.fn() }));

afterEach(() => { vi.restoreAllMocks(); vi.resetAllMocks(); });

const cookieStore = () => ({ get: () => ({ value: "test-token" }) }) as unknown as Awaited<ReturnType<typeof cookies>>;

test("a prerender cannot start a private hold lookup before the request arrives", async () => {
  let acceptRequest!: () => void;
  vi.mocked(connection).mockImplementation(() => new Promise<void>(resolve => { acceptRequest = resolve; }));
  vi.mocked(cookies).mockResolvedValue(cookieStore());
  vi.mocked(getHeldBooking).mockResolvedValue(null);
  const loading = loadHoldContext();
  await Promise.resolve();
  await Promise.resolve();
  expect(getHeldBooking).not.toHaveBeenCalled();
  acceptRequest();
  await expect(loading).resolves.toEqual({ kind: "none" });
  expect(getHeldBooking).toHaveBeenCalledTimes(1);
});

test("framework request cancellation is not reported as a booking error", async () => {
  const aborted = new Error("request render canceled");
  vi.mocked(connection).mockRejectedValue(aborted);
  vi.mocked(cookies).mockResolvedValue(cookieStore());
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(loadHoldContext()).rejects.toBe(aborted);
  expect(log).not.toHaveBeenCalled();
  expect(getHeldBooking).not.toHaveBeenCalled();
});

test("a real hold lookup failure still produces the recoverable error state", async () => {
  vi.mocked(connection).mockResolvedValue(undefined);
  vi.mocked(cookies).mockResolvedValue(cookieStore());
  const failed = new Error("database unavailable");
  vi.mocked(getHeldBooking).mockRejectedValue(failed);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(loadHoldContext()).resolves.toEqual({ kind: "error" });
  expect(log).toHaveBeenCalledWith("loadHoldContext failed", failed);
});
