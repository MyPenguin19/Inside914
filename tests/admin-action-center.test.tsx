import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
const fixtures = vi.hoisted(() => ({read:vi.fn(),summaries:vi.fn(),bookings:vi.fn()}));
vi.mock("@/lib/admin/auth", () => ({requireAdmin:async () => ({now:Date.parse("2026-12-08"),supabase:{from:(table:string) => table === "bookings" ? {select:() => ({in:fixtures.bookings})} : {select:() => ({is:() => ({order:() => ({order:() => ({range:fixtures.read})})})})}}})}));
vi.mock("@/lib/admin/data", () => ({listCampaignSummaries:fixtures.summaries}));
vi.mock("@/lib/operations/notifications", () => ({ownerNotificationsConfigured:() => true}));
vi.mock("@/app/admin/operations-actions", () => ({acknowledgeAlert:vi.fn()}));
import { ActionCenter } from "@/components/admin/action-center";
afterEach(() => {cleanup();vi.resetAllMocks();});

test("grouped reservation updates link to each business by name", async () => {
  const bookings = ["Oak Dental", "Village Books"].map((businessName, i) => ({
    id: "booking-" + i, editionId: "campaign", status: "reserved", contact: { businessName, email: "contact" + i + "@example.com" }, claims: [], priceCents: 39900,
  }));
  fixtures.summaries.mockResolvedValue([{ edition: { id: "campaign", status: "open", artworkDeadline: "2099-01-01" }, slots: [], bookings }]);
  fixtures.read.mockResolvedValue({ data: bookings.map(({ id }) => ({
    id, kind: "reservation", logical_key: "reservation:" + id, title: "New confirmed reservation",
    href: "/admin/advertisers/" + id, created_at: "2026-12-08T12:00:00Z",
  })), error: null });
  render(await ActionCenter());
  const group = screen.getByText("New confirmed reservation").closest("summary");
  expect(group?.textContent).toContain("2 updates");
  for (const { id, contact } of bookings) {
    expect(screen.getByText(contact.businessName).getAttribute("href")).toBe("/admin/advertisers/" + id);
  }
});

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

const historicalId = "12345678-1234-4234-8234-123456789012";
const historicalAlert = (kind = "reservation") => ({id:kind,kind,logical_key:`${kind === "artwork" ? "review" : "reservation"}:${historicalId}`,title:"Historical booking update",href:`/admin/advertisers/${historicalId}`,created_at:"2026-12-08T12:00:00Z"});

test("canceled bookings outside the current campaigns cannot conceal an older payment alert", async () => {
  fixtures.summaries.mockResolvedValue([]);
  fixtures.bookings.mockResolvedValue({data:[{id:historicalId,status:"cancelled",booking_artwork:null}],error:null});
  fixtures.read.mockResolvedValueOnce({data:Array.from({length:12},(_,i)=>({...historicalAlert(i%2 ? "artwork" : "reservation"),id:String(i)})),error:null})
    .mockResolvedValueOnce({data:[{id:"payment",kind:"payment",logical_key:"payment-conflict:any",title:"Payment needs review",href:"/admin/payments",created_at:"2026-12-08T11:00:00Z"}],error:null});
  render(await ActionCenter());
  expect(screen.queryByText("Historical booking update",{exact:false})).toBeNull();
  expect(screen.getByText("Payment needs review",{exact:false})).toBeTruthy();
  expect(fixtures.bookings).toHaveBeenCalledExactlyOnceWith("id",[historicalId]);
  expect(fixtures.read).toHaveBeenLastCalledWith(12,23);
});

test("reviewed artwork in a finished campaign no longer needs attention", async () => {
  fixtures.summaries.mockResolvedValue([]);
  fixtures.bookings.mockResolvedValue({data:[{id:historicalId,status:"reserved",booking_artwork:{status:"ready",crop_width:200,review_status:"approved",updated_at:"2026-12-08"}}],error:null});
  fixtures.read.mockResolvedValue({data:[historicalAlert("artwork")],error:null});
  render(await ActionCenter());
  expect(screen.queryByText("Historical booking update",{exact:false})).toBeNull();
  expect(screen.getByText(/You’re caught up/)).toBeTruthy();
});

test("a missing booking remains visible instead of being assumed resolved", async () => {
  fixtures.summaries.mockResolvedValue([]);
  fixtures.bookings.mockResolvedValue({data:[],error:null});
  fixtures.read.mockResolvedValue({data:[historicalAlert()],error:null});
  render(await ActionCenter());
  expect(screen.getByText("Historical booking update",{exact:false})).toBeTruthy();
  expect(screen.queryByText(/You’re caught up/)).toBeNull();
});

test("a historical booking lookup failure is visible and never reports caught up", async () => {
  fixtures.summaries.mockResolvedValue([]);
  fixtures.bookings.mockResolvedValue({data:null,error:{message:"unavailable"}});
  fixtures.read.mockResolvedValue({data:[historicalAlert()],error:null});
  render(await ActionCenter());
  expect(screen.getByRole("alert").textContent).toContain("couldn't load");
  expect(screen.queryByText(/You’re caught up/)).toBeNull();
});
