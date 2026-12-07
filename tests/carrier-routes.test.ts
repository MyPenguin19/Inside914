import { expect, test } from "vitest";
import snapshot from "@/lib/carrier-routes/data/10510.json";
import { parseUspsRoutes, planRoute, routePlanCsv, routePlanSchema, routeTotals } from "@/lib/carrier-routes/model";
const routes = parseUspsRoutes(snapshot.data, "10510");
const plan = routes.map(route => planRoute(route, {zip: "10510", routes, fetchedAt: snapshot.fetchedAt, source: "snapshot"}));

test("supplied USPS routes preserve IDs, counts, and longitude/latitude conversion", () => {
  expect(routes).toHaveLength(12);
  expect(routes[0]).toMatchObject({id: "10510C001", homes: 226, businesses: 60});
  const [lng, lat] = snapshot.data.results[0].value.features[0].geometry.paths[0][0];
  expect(routes[0].paths[0][0]).toEqual([lat, lng]);
  expect(routeTotals(plan.slice(0, 2))).toEqual({homes: 549, businesses: 127});
  expect(routePlanSchema.parse(plan)).toHaveLength(12);
});
test("another ZIP never receives the Briarcliff snapshot's routes", () => {
  expect(parseUspsRoutes(snapshot.data, "10601")).toEqual([]);
});
test.each(["coordinates", "reference", "negative count", "duplicate", "null count"])("rejects invalid %s", kind => {
  const input = structuredClone(snapshot.data);
  const value = input.results[0].value;
  if (kind === "coordinates") value.features[0].geometry.paths[0][0][0] = 999;
  if (kind === "reference") value.spatialReference.latestWkid = 3857;
  if (kind === "negative count") value.features[0].attributes.RES_CNT = -1;
  if (kind === "duplicate") value.features.push(value.features[0]);
  if (kind === "null count") Object.assign(value.features[0].attributes, {RES_CNT: null});
  expect(() => parseUspsRoutes(input, "10510")).toThrow();
});
test("saved plans reject duplicates, mismatched ZIPs and excessive plans", () => {
  expect(routePlanSchema.safeParse([plan[0], plan[0]]).success).toBe(false);
  expect(routePlanSchema.safeParse([{...plan[0], zip: "10601"}]).success).toBe(false);
  expect(routePlanSchema.safeParse(Array(201).fill(plan[0])).success).toBe(false);
  expect(routePlanSchema.parse([])).toEqual([]);
});
test("exports dated, spreadsheet-safe data without quoting or formula injection", () => {
  const csv = routePlanCsv([{...plan[0], city: '=HYPERLINK("bad")'}]);
  expect(csv).toContain('"\'=HYPERLINK(""bad"")"');
  expect(csv).toContain('"226","60","286"');
  expect(csv).toContain(snapshot.fetchedAt);
});
