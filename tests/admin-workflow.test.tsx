import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { CampaignBadge } from "@/components/admin/ui";
import { Filters } from "@/components/admin/filters";
import { campaignNextStep, campaignSection } from "@/lib/admin/workflow";
import { campaignStats, type AdminEdition } from "@/lib/admin/metrics";

afterEach(cleanup);
const now = Date.parse("2026-11-03T12:00:00Z");
const edition: AdminEdition = { id: "campaign", zoneName: "Northern Westchester", households: 5000, issueMonth: "2027-01-01", artworkDeadline: "2026-12-15T23:59:00Z", mailDate: null, status: "open" };
const stats = { ...campaignStats(edition, [], [], now), totalUnits: 10, sellableUnits: 10, reservedUnits: 4, fullyReserved: false };

test("full campaigns show capacity without hiding pauses, closed reservations or print progress", () => {
  const { rerender } = render(<CampaignBadge edition={edition} fullyReserved={false} />);
  expect(screen.getByText("Taking reservations")).toBeTruthy();
  rerender(<CampaignBadge edition={edition} fullyReserved />);
  expect(screen.getByText("Fully reserved")).toBeTruthy();
  rerender(<CampaignBadge edition={{ ...edition, pausedAt: "2026-11-02" }} fullyReserved />);
  expect(screen.getByText("Reservations paused")).toBeTruthy();
  rerender(<CampaignBadge edition={{ ...edition, status: "closed" }} fullyReserved />);
  expect(screen.getByText("Reservations closed")).toBeTruthy();
  rerender(<CampaignBadge edition={edition} fullyReserved operation="Ready to mail" />);
  expect(screen.getByText("Ready to mail")).toBeTruthy();
});

test("expired, paused and finished campaigns never prompt the owner to invite more advertisers", () => {
  expect(campaignNextStep({ ...edition, artworkDeadline: "2026-11-01" }, stats, now).title).toBe("Choose what happens next");
  expect(campaignNextStep({ ...edition, pausedAt: "2026-11-02" }, stats, now).title).toBe("Reservations are paused");
  for (const status of ["cancelled", "completed", "mailed"]) expect(campaignNextStep({ ...edition, status }, stats, now).href).toContain("view=settings");
  expect(campaignNextStep({ ...edition, archivedAt: "2026-11-02" }, stats, now).title).toBe("Campaign archived");
});

test("full campaigns with unreviewed ads lead to that campaign’s queue, not another campaign", () => {
  const full = { ...stats, fullyReserved: true, reservedUnits: 10, artworkAwaitingReview: 2 };
  expect(campaignNextStep(edition, full, now).href).toBe("/admin/artwork?campaign=campaign");
  const next = campaignNextStep(edition, { ...full, artworkAwaitingReview: 0 }, now);
  expect(next.href).toBe("/admin/campaigns/campaign?view=mailing");
  expect(next.detail).toContain("requirement is checked"); // Full alone does not mean paid or ready to mail.
  expect(campaignSection(["settings"])).toBe("overview");
  expect(campaignSection("unknown")).toBe("overview");
  expect(campaignSection("routes")).toBe("overview"); // Route planning is a separate optional admin tool.
});

test("All is explicit and status changes keep the search and campaign together", () => {
  render(<Filters base="/admin/artwork" filter="pending" filters={[["pending", "Awaiting review"], ["all", "All"]]} q="A & B" campaign="campaign" campaigns={[{id:"campaign",label:"North"}]} />);
  const url = new URL(screen.getByRole("link", {name:"All"}).getAttribute("href")!, "http://localhost");
  expect(Object.fromEntries(url.searchParams)).toEqual({filter:"all",q:"A & B",campaign:"campaign"});
  const form = screen.getByRole("search") as HTMLFormElement;
  expect(Object.fromEntries(new FormData(form))).toEqual({filter:"pending",q:"A & B",campaign:"campaign"});
});

test("Clear search removes the query while keeping the campaign and status", () => {
  render(<Filters base="/admin/payments" filter="all" filters={[["confirmed", "Reservations"], ["all", "All"]]} q="Bakery" campaign="campaign" campaigns={[{id:"campaign",label:"North"}]} />);
  expect(new FormData(screen.getByRole("search") as HTMLFormElement).get("filter")).toBe("all");
  expect(screen.getByRole("link", {name:"Clear search"}).getAttribute("href")).toBe("/admin/payments?filter=all&campaign=campaign");
});

test("retained admin pages keep search labels associated with their own fields", () => {
  // Next.js can retain a previously visited page while showing the next one.
  render(<>{["advertisers", "artwork", "payments"].map(page => <section key={page} aria-label={page}>
    <Filters base={`/admin/${page}`} filter="all" filters={[["all", "All"]]} campaigns={[{id:"campaign",label:"North"}]} />
  </section>)}</>);
  for (const page of ["advertisers", "artwork", "payments"]) {
    const region = within(screen.getByRole("region", {name:page}));
    expect(region.getByRole("combobox", {name:"Campaign"})).toBeTruthy();
    expect(region.getByRole("textbox", {name:"Search business, contact or email"})).toBeTruthy();
  }
  const ids = [...document.querySelectorAll("input[id], select[id]")].map(el => el.id);
  expect(new Set(ids).size).toBe(ids.length);
});
