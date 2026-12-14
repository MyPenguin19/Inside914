import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { RoutePlanner } from "@/components/admin/routes/route-planner";
import { parseUspsRoutes, type LookupResult } from "@/lib/carrier-routes/model";
import snapshot from "@/lib/carrier-routes/data/10510.json";
const mocks = vi.hoisted(() => ({lookup: vi.fn()}));
vi.mock("@/app/admin/admin-actions", () => ({lookupCarrierRoutes: mocks.lookup}));
vi.mock("next/dynamic", () => ({default: () => () => <div data-testid="route-map">Map preview</div>}));
vi.mock("@/components/admin/routes/route-map", () => ({default: () => <div>Map preview</div>}));
const routes = parseUspsRoutes(snapshot.data, "10510").slice(0, 2);
const data = {zip: "10510", routes, fetchedAt: snapshot.fetchedAt, source: "usps" as const};
beforeEach(() => {mocks.lookup.mockResolvedValue({ok: true, data});});
afterEach(() => {cleanup(); vi.restoreAllMocks(); vi.resetAllMocks(); vi.unstubAllGlobals();});
const find = () => fireEvent.click(screen.getByRole("button", {name: "Find routes"}));
async function selectFirst() {
  find(); fireEvent.click(await screen.findByRole("checkbox", {name:"Route 10510C001"}));
}

test("standalone lookup, selection and totals need no campaign or save step", async () => {
  render(<RoutePlanner />); await selectFirst();
  expect(screen.getByText("226")).toBeTruthy(); expect(screen.getByText("286")).toBeTruthy();
  expect(screen.queryByRole("button", {name: "Save route plan"})).toBeNull();
  expect(screen.queryByText(/Campaign target/)).toBeNull();
  fireEvent.click(screen.getByRole("button", {name: "Map"}));
  expect(screen.getByRole("button", {name: "Map"}).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", {name:"Clear selection"}));
  expect((screen.getByRole("button", {name:"Export CSV"}) as HTMLButtonElement).disabled).toBe(true);
});
test("existing selections survive ZIP changes and lookup errors", async () => {
  render(<RoutePlanner />); await selectFirst();
  mocks.lookup.mockResolvedValueOnce({ok: false, message: "USPS is unavailable."});
  fireEvent.change(screen.getByLabelText("ZIP code"), {target: {value: "10601"}}); find();
  expect(await screen.findByRole("alert")).toBeTruthy(); expect(screen.getByText("226")).toBeTruthy();
});
test("stale ZIP responses cannot replace a newer lookup", async () => {
  let resolveOld!: (value: LookupResult) => void;
  mocks.lookup.mockReturnValueOnce(new Promise<LookupResult>(resolve => {resolveOld = resolve;}));
  render(<RoutePlanner />); find();
  fireEvent.change(screen.getByLabelText("ZIP code"), {target: {value: "10601"}});
  mocks.lookup.mockResolvedValueOnce({ok: true, data: {...data, zip: "10601", routes: []}});
  fireEvent.click(screen.getByRole("button", {name: "Searching…"}));
  await screen.findByText("No carrier routes were found for 10601. Try another ZIP code.");
  await act(async () => resolveOld({ok: true, data}));
  expect(screen.queryByRole("checkbox", {name: "Route 10510C001"})).toBeNull();
});
test("map zoom keeps unexported routes without a prompt while leaving still warns", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const onZoom = vi.fn();
  render(<>
    <RoutePlanner />
    <a href="#" role="button" onClick={event => { event.preventDefault(); onZoom(); }}><span>+</span></a>
    <a href="/admin">Home</a>
  </>);
  await selectFirst();
  fireEvent.click(screen.getByText("+"));
  expect(onZoom).toHaveBeenCalledOnce();
  expect(confirm).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("link", {name: "Home"}));
  expect(confirm).toHaveBeenCalledOnce();
  expect(screen.getByText("1 route selected · Not exported")).toBeTruthy();
});
test("CSV export keeps selected routes without a campaign identifier or database write", async () => {
  const create = vi.fn(() => "blob:routes");
  vi.stubGlobal("URL", {createObjectURL:create, revokeObjectURL:vi.fn()});
  let download = "";
  vi.spyOn(HTMLAnchorElement.prototype,"click").mockImplementation(function(this:HTMLAnchorElement) {download=this.download;});
  render(<RoutePlanner />); await selectFirst();
  const before = new Event("beforeunload",{cancelable:true}); window.dispatchEvent(before);
  expect(before.defaultPrevented).toBe(true);
  fireEvent.click(screen.getByRole("button",{name:"Export CSV"}));
  expect(create).toHaveBeenCalledOnce(); expect(download).toBe("inside914-routes.csv");
  expect(screen.getByText("Route selections exported as CSV.")).toBeTruthy();
  expect(screen.getByText(/1 route selected · Exported/)).toBeTruthy();
  const after = new Event("beforeunload",{cancelable:true}); window.dispatchEvent(after);
  expect(after.defaultPrevented).toBe(false);
});
