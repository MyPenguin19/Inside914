import { beforeEach, expect, test, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { campaignOriginals } from "@/lib/admin/originals";

let count = 10;
const info = vi.fn();
const db = { from: (table: string) => {
  let id: string | undefined;
  let single = false;
  const query = {
    select: () => query, order: () => query, limit: () => query,
    eq: (key: string, value: string) => { if (key === "id") id = value; return query; },
    maybeSingle: () => { single = true; return query; },
    then: (resolve: (result: unknown) => void) => Promise.resolve({ error: null, data:
      table === "editions" ? { id: "campaign", zones: { name: "Central" } } :
      table === "artwork_uploads" ? [] : single ? {
        id, reference: id, editions: { name: "Campaign", zones: { name: "Central" } }, booking_contacts: { business_name: id }, booking_slots: [],
        booking_artwork: { status: "ready", storage_path: `original/${id}.png`, content_type: "image/png", byte_size: 100, width_px: 100, height_px: 100 },
      } : Array.from({ length: count }, (_, i) => ({ id: `booking-${i}`, booking_contacts: {}, booking_artwork: { id: `art-${i}` } })),
    }).then(resolve),
  };
  return query;
} } as never;
const storage = { storage: { from: () => ({ info }) } } as never;
beforeEach(() => { count = 10; info.mockReset(); });

test("original checks overlap without exceeding three in flight and preserve file order", async () => {
  let inFlight = 0, peak = 0;
  info.mockImplementation(async () => {
    peak = Math.max(peak, ++inFlight);
    await Promise.resolve();
    inFlight--;
    return { data: { size: 100, contentType: "image/png" }, error: null };
  });
  const plan = await campaignOriginals(db, storage, "campaign");
  expect(peak).toBe(3);
  expect(plan?.sources.map(source => source.bookingId)).toEqual(Array.from({ length: 10 }, (_, i) => `booking-${i}`));
  expect(plan?.sources.every(source => source.issue === null)).toBe(true);
  expect(info).toHaveBeenCalledTimes(10);
});

test("a missing original stays unavailable instead of making the rest look verified", async () => {
  count = 4;
  info.mockImplementation(async (path: string) => path.includes("booking-1")
    ? { data: null, error: new Error("missing") }
    : { data: { size: 100, contentType: "image/png" }, error: null });
  const plan = await campaignOriginals(db, storage, "campaign");
  expect(plan?.sources).toHaveLength(4);
  expect(plan?.sources[1].issue).toContain("unavailable");
  expect(plan?.sources.filter(source => source.issue)).toHaveLength(1);
});

test("batching retains the archive file limit", async () => {
  count = 101;
  info.mockResolvedValue({ data: { size: 100, contentType: "image/png" }, error: null });
  await expect(campaignOriginals(db, storage, "campaign")).rejects.toThrow("100-file archive limit");
  expect(info.mock.calls.length).toBeLessThanOrEqual(100);
});
