import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import RouteMap from "@/components/admin/routes/route-map";
import type { CarrierRoute } from "@/lib/carrier-routes/model";

const mocks = vi.hoisted(() => ({fitBounds: vi.fn(), invalidateSize: vi.fn(), remove: vi.fn()}));
vi.mock("leaflet", () => {
  const layer = () => ({addTo: vi.fn().mockReturnThis(), on: vi.fn().mockReturnThis(),
    bindTooltip: vi.fn().mockReturnThis(), setStyle: vi.fn(), remove: vi.fn()});
  return {default: {map: () => mocks, control: {zoom: layer}, tileLayer: layer,
    layerGroup: layer, polyline: layer, latLngBounds: (points: unknown) => points}};
});
let resize: () => void;
let width = 0;
let height = 0;
const route = {id: "10510C001", paths: [[[41.1, -73.8], [41.2, -73.9]]], homes: 226, businesses: 60} as CarrierRoute;
const props = {routes: [route], selectedIds: [], onToggle: vi.fn(), readOnly: false};
beforeEach(() => {
  width = 0; height = 0;
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => width);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => height);
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { resize = callback; }
    observe() {} disconnect() {}
  });
});
afterEach(() => {cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); vi.unstubAllGlobals();});

test("fits mobile routes only after the hidden map becomes visible, preserving later user zoom", () => {
  render(<RouteMap {...props}/>);
  expect(mocks.fitBounds).not.toHaveBeenCalled();
  width = 290; height = 320;
  act(() => resize());
  expect(mocks.fitBounds).toHaveBeenCalledExactlyOnceWith(route.paths.flat(), {padding: [24, 24], maxZoom: 15, animate: false});
  width = 400;
  act(() => resize());
  expect(mocks.fitBounds).toHaveBeenCalledTimes(1);
  expect(mocks.invalidateSize).toHaveBeenCalledTimes(2);
});

test("a ZIP lookup while hidden fits the latest routes when reopened", () => {
  const {rerender} = render(<RouteMap {...props}/>);
  const newer = {...route, paths: [[[42, -73], [43, -74]]] as CarrierRoute["paths"]};
  rerender(<RouteMap {...props} routes={[newer]}/>);
  width = 290; height = 320;
  act(() => resize());
  expect(mocks.fitBounds).toHaveBeenCalledExactlyOnceWith(newer.paths.flat(), expect.anything());
});

test("a visible desktop map fits immediately and selected routes do not reset its viewport", () => {
  width = 640; height = 448;
  const {rerender} = render(<RouteMap {...props}/>);
  expect(mocks.fitBounds).toHaveBeenCalledTimes(1);
  rerender(<RouteMap {...props} selectedIds={[route.id]}/>);
  expect(mocks.fitBounds).toHaveBeenCalledTimes(1);
});
