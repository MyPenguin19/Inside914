// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";
const mocks = vi.hoisted(() => ({auth: vi.fn(), rpc: vi.fn(), lookup: vi.fn()}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/auth", () => ({requireAdmin: mocks.auth}));
vi.mock("@/lib/carrier-routes/service", () => ({fetchCarrierRoutes: mocks.lookup}));
vi.mock("next/cache", () => ({refresh: vi.fn()}));
import {lookupCarrierRoutes} from "@/app/admin/admin-actions";
beforeEach(() => {vi.resetAllMocks(); mocks.auth.mockResolvedValue({supabase: {rpc: mocks.rpc}});});
test("route lookup authorizes before requesting USPS", async () => {
  mocks.auth.mockRejectedValue(new Error("not admin"));
  await expect(lookupCarrierRoutes("10510")).rejects.toThrow("not admin");
  expect(mocks.lookup).not.toHaveBeenCalled(); expect(mocks.rpc).not.toHaveBeenCalled();
});
test("invalid inputs cannot trigger outbound lookups or RPCs", async () => {
  expect(await lookupCarrierRoutes("10510&ZIP=99999")).toMatchObject({ok:false});
  expect(mocks.lookup).not.toHaveBeenCalled(); expect(mocks.rpc).not.toHaveBeenCalled();
});
test("lookup works without a campaign and never writes to the database", async () => {
  const result = {ok:true,data:{zip:"10601",routes:[],source:"usps",fetchedAt:"2026-12-07T00:00:00Z"}};
  mocks.lookup.mockResolvedValue(result);
  expect(await lookupCarrierRoutes("10601")).toEqual(result);
  expect(mocks.lookup).toHaveBeenCalledExactlyOnceWith("10601");
  expect(mocks.rpc).not.toHaveBeenCalled();
});
