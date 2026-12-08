import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
const fixtures = vi.hoisted(() => ({read:vi.fn(),summaries:vi.fn()}));
vi.mock("@/lib/admin/auth", () => ({requireAdmin:async () => ({now:Date.parse("2026-12-08"),supabase:{from:() => ({select:() => ({is:() => ({order:() => ({order:() => ({range:fixtures.read})})})})})}})}));
vi.mock("@/lib/admin/data", () => ({listCampaignSummaries:fixtures.summaries}));
vi.mock("@/lib/operations/notifications", () => ({ownerNotificationsConfigured:() => true}));
vi.mock("@/app/admin/operations-actions", () => ({acknowledgeAlert:vi.fn()}));
import { ActionCenter } from "@/components/admin/action-center";
afterEach(() => {cleanup();vi.resetAllMocks();});

function stalePage() {
  fixtures.summaries.mockResolvedValue([{edition:{id:"campaign",status:"open",artworkDeadline:"2099-01-01"},slots:[],bookings:[{id:"cancelled",editionId:"campaign",status:"cancelled",claims:[]}]}]);
  return Array.from({length:12},(_,i) => ({id:String(i),kind:"reservation",logical_key:"reservation:cancelled",title:"Old canceled reservation",href:"/admin/advertisers/cancelled",created_at:"2026-12-08T12:00:00Z"}));
}

test("stale events do not hide an older actionable payment alert", async () => {
  fixtures.read.mockResolvedValueOnce({data:stalePage(),error:null}).mockResolvedValueOnce({data:[{id:"payment",kind:"payment",logical_key:"payment-conflict:cancelled",title:"Payment needs review",href:"/admin/payments",created_at:"2026-12-08T11:00:00Z"}],error:null});
  render(await ActionCenter());
  expect(screen.getByText("Payment needs review",{exact:false})).toBeTruthy();
  expect(screen.queryByText("Old canceled reservation",{exact:false})).toBeNull();
  expect(screen.queryByText(/You’re caught up/)).toBeNull();
  expect(fixtures.read).toHaveBeenLastCalledWith(12,23);
});

test("a later alert read failure never reports that the owner is caught up", async () => {
  fixtures.read.mockResolvedValueOnce({data:stalePage(),error:null}).mockResolvedValueOnce({data:null,error:{message:"unavailable"}});
  render(await ActionCenter());
  expect(screen.getByRole("alert").textContent).toContain("Some alerts could not be loaded");
  expect(screen.queryByText(/You’re caught up/)).toBeNull();
});
