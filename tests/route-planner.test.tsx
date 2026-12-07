import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RoutePlanner } from "@/components/admin/routes/route-planner";
import { parseUspsRoutes, planRoute, type LookupResult } from "@/lib/carrier-routes/model";
import snapshot from "@/lib/carrier-routes/data/10510.json";
const mocks = vi.hoisted(() => ({lookup: vi.fn(), save: vi.fn()}));
vi.mock("@/app/admin/admin-actions", () => ({lookupCarrierRoutes: mocks.lookup, saveCampaignRoutePlan: mocks.save}));
vi.mock("next/dynamic", () => ({default: () => () => <div data-testid="route-map">Map preview</div>}));
const routes = parseUspsRoutes(snapshot.data, "10510").slice(0, 2);
const data = {zip: "10510", routes, fetchedAt: snapshot.fetchedAt, source: "usps" as const};
const props = {editionId: "00000000-0000-4000-8000-000000000001", initialRoutes: [], initialRevision: 0, targetQuantity: 5000, readOnly: false};
beforeEach(() => {mocks.lookup.mockResolvedValue({ok: true, data}); mocks.save.mockResolvedValue({ok: true, revision: 1});});
afterEach(() => {cleanup(); vi.resetAllMocks();});
const find = () => fireEvent.click(screen.getByRole("button", {name: "Find routes"}));

test("lookup, selection, totals and campaign-specific save work without booking mutations", async () => {
  render(<RoutePlanner {...props} />); find();
  fireEvent.click(await screen.findByRole("checkbox", {name: "Route 10510C001"}));
  expect(screen.getByText("226")).toBeTruthy(); expect(screen.getByText("286")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", {name: "Save route plan"}));
  await screen.findByText("Route plan saved to this campaign.");
  expect(mocks.save).toHaveBeenCalledWith({editionId: props.editionId, revision: 0, routes: [planRoute(routes[0], data)]});
  expect((screen.getByRole("button", {name: "Save route plan"}) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", {name: "Map"}));
  expect(screen.getByRole("button", {name: "Map"}).getAttribute("aria-pressed")).toBe("true");
});
test("existing selections survive ZIP changes and lookup errors", async () => {
  render(<RoutePlanner {...props} initialRoutes={[planRoute(routes[0], data)]} initialRevision={4} />);
  mocks.lookup.mockResolvedValueOnce({ok: false, message: "USPS is unavailable."});
  fireEvent.change(screen.getByLabelText("ZIP code"), {target: {value: "10601"}}); find();
  expect(await screen.findByRole("alert")).toBeTruthy(); expect(screen.getByText("226")).toBeTruthy();
  expect(mocks.save).not.toHaveBeenCalled();
});
test("stale ZIP responses cannot replace a newer lookup", async () => {
  let resolveOld!: (value: LookupResult) => void;
  mocks.lookup.mockReturnValueOnce(new Promise<LookupResult>(resolve => {resolveOld = resolve;}));
  render(<RoutePlanner {...props} />); find();
  fireEvent.change(screen.getByLabelText("ZIP code"), {target: {value: "10601"}});
  mocks.lookup.mockResolvedValueOnce({ok: true, data: {...data, zip: "10601", routes: []}});
  fireEvent.click(screen.getByRole("button", {name: "Searching…"}));
  await screen.findByText("No carrier routes were found for 10601. Try another ZIP code.");
  await act(async () => resolveOld({ok: true, data}));
  expect(screen.queryByRole("checkbox", {name: "Route 10510C001"})).toBeNull();
});
test("stale saves show conflict and retain unsaved selections", async () => {
  mocks.save.mockResolvedValue({ok: false, message: "Someone saved a newer plan. Reload this page before making further changes."});
  render(<RoutePlanner {...props} />); find();
  fireEvent.click(await screen.findByRole("checkbox", {name: "Route 10510C001"}));
  fireEvent.click(screen.getByRole("button", {name: "Save route plan"}));
  await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("newer plan"));
  expect(screen.getByText(/Unsaved changes/)).toBeTruthy();
});
test("archived campaign permits viewing and export but no selection changes", async () => {
  render(<RoutePlanner {...props} initialRoutes={[planRoute(routes[0], data)]} initialRevision={1} readOnly />); find();
  expect((await screen.findByRole("checkbox", {name: "Route 10510C001"}) as HTMLInputElement).disabled).toBe(true);
  for (const name of ["Save route plan", "Clear selection", "Remove route 10510C001"]) expect((screen.getByRole("button", {name, hidden: true}) as HTMLButtonElement).disabled).toBe(true);
  expect(mocks.save).not.toHaveBeenCalled();
});
