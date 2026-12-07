// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";
const mocks = vi.hoisted(() => ({auth: vi.fn(), rpc: vi.fn(), lookup: vi.fn()}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/auth", () => ({requireAdmin: mocks.auth}));
vi.mock("@/lib/carrier-routes/service", () => ({fetchCarrierRoutes: mocks.lookup}));
vi.mock("next/cache", () => ({refresh: vi.fn()}));
import {lookupCarrierRoutes, saveCampaignRoutePlan} from "@/app/admin/admin-actions";
const editionId = "00000000-0000-4000-8000-000000000001";
beforeEach(() => {vi.resetAllMocks(); mocks.auth.mockResolvedValue({supabase: {rpc: mocks.rpc}});});
test("both actions authorize before requesting USPS or writing a plan", async () => {
  mocks.auth.mockRejectedValue(new Error("not admin"));
  await expect(lookupCarrierRoutes("10510")).rejects.toThrow("not admin");
  await expect(saveCampaignRoutePlan({editionId, revision:0, routes:[]})).rejects.toThrow("not admin");
  expect(mocks.lookup).not.toHaveBeenCalled(); expect(mocks.rpc).not.toHaveBeenCalled();
});
test("invalid inputs cannot trigger outbound lookups or RPCs", async () => {
  expect(await lookupCarrierRoutes("10510&ZIP=99999")).toMatchObject({ok:false});
  expect(await saveCampaignRoutePlan({editionId, revision:-1, routes:[]})).toMatchObject({ok:false});
  expect(mocks.lookup).not.toHaveBeenCalled(); expect(mocks.rpc).not.toHaveBeenCalled();
});
test("saves through the signed-in admin RPC and returns the persisted revision", async () => {
  mocks.rpc.mockResolvedValue({data:4,error:null});
  expect(await saveCampaignRoutePlan({editionId,revision:3,routes:[]})).toEqual({ok:true,revision:4});
  expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("admin_save_route_plan",{p_edition:editionId,p_revision:3,p_routes:[]});
});
test("a conflicting write is explicit instead of appearing to succeed", async () => {
  mocks.rpc.mockResolvedValue({data:null,error:{message:"route_plan_conflict"}});
  expect(await saveCampaignRoutePlan({editionId,revision:3,routes:[]})).toMatchObject({ok:false,message:expect.stringContaining("newer plan")});
});
