import { z } from "zod";

export const zipSchema = z.string().regex(/^\d{5}$/, "Enter a five-digit ZIP code.");
const count = z.number().int().min(0).max(100000);
export const plannedRouteSchema = z.object({
  id: z.string().regex(/^\d{5}[A-Z]\d{3}$/),
  zip: zipSchema,
  city: z.string().max(120),
  homes: count,
  businesses: count,
  fetchedAt: z.iso.datetime(),
  source: z.enum(["usps", "snapshot"]),
}).refine(route => route.id.startsWith(route.zip), "Route and ZIP code must match.");
export const routePlanSchema = z.array(plannedRouteSchema).max(200)
  .refine(routes => new Set(routes.map(route => route.id)).size === routes.length, "A route can only be selected once.");
export type PlannedRoute = z.infer<typeof plannedRouteSchema>;
export type CarrierRoute = Omit<PlannedRoute, "fetchedAt" | "source"> & {
  paths: [number, number][][]; // Leaflet latitude, longitude
  medianIncome: number | null;
  medianAge: number | null;
};
export type RouteLookup = { zip: string; routes: CarrierRoute[]; source: PlannedRoute["source"]; fetchedAt: string };
export type LookupResult = { ok: true; data: RouteLookup } | { ok: false; message: string };
export type SavePlanResult = { ok: true; revision: number } | { ok: false; message: string };

const coordinate = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const feature = z.object({
  attributes: z.object({ ZIP_CRID: z.string(), ZIP_CODE: z.string(), CITY_STATE: z.string().max(120),
    RES_CNT: count, BUS_CNT: count, MED_INCOME: z.number().nullable().optional(), MED_AGE: z.number().nullable().optional() }),
  geometry: z.object({ paths: z.array(z.array(coordinate).min(2).max(20000)).min(1).max(1000) }),
});
const response = z.object({ results: z.array(z.object({ paramName: z.string(), value: z.unknown() })).max(20) });
const featureSet = z.object({
  geometryType: z.literal("esriGeometryPolyline"),
  spatialReference: z.object({ wkid: z.number(), latestWkid: z.number().optional() }),
  features: z.array(z.unknown()).max(1000),
});

// The RoutePost source supplies USPS ArcGIS paths in longitude/latitude order.
// Fail closed on malformed features rather than displaying misleading partial counts.
export function parseUspsRoutes(input: unknown, zip: string): CarrierRoute[] {
  zipSchema.parse(zip);
  const result = response.parse(input).results.find(r => r.paramName === "Output_Feature_Class");
  const set = featureSet.parse(result?.value);
  if ((set.spatialReference.latestWkid ?? set.spatialReference.wkid) !== 4326) throw new Error("Unsupported route coordinates");
  const routes = set.features.map(raw => {
    const { attributes: a, geometry } = feature.parse(raw);
    if (!/^\d{5}[A-Z]\d{3}$/.test(a.ZIP_CRID) || !a.ZIP_CRID.startsWith(a.ZIP_CODE)) throw new Error("Invalid route ID");
    return { id: a.ZIP_CRID, zip: a.ZIP_CODE, city: a.CITY_STATE, homes: a.RES_CNT, businesses: a.BUS_CNT,
      medianIncome: a.MED_INCOME != null && a.MED_INCOME > 0 ? a.MED_INCOME : null,
      medianAge: a.MED_AGE != null && a.MED_AGE > 0 ? a.MED_AGE : null,
      paths: geometry.paths.map(path => path.map(([lng, lat]): [number, number] => [lat, lng])),
    };
  }).filter(route => route.zip === zip).sort((a,b) => a.id.localeCompare(b.id));
  if (new Set(routes.map(r => r.id)).size !== routes.length) throw new Error("Duplicate route data");
  return routes;
}

export function planRoute(route: CarrierRoute, lookup: RouteLookup): PlannedRoute {
  return { id: route.id, zip: route.zip, city: route.city, homes: route.homes, businesses: route.businesses,
    fetchedAt: lookup.fetchedAt, source: lookup.source };
}
export function routeTotals(routes: readonly Pick<PlannedRoute, "homes" | "businesses">[]) {
  return routes.reduce((sum, r) => ({ homes: sum.homes + r.homes, businesses: sum.businesses + r.businesses }), {homes: 0, businesses: 0});
}
export function routePlanCsv(routes: PlannedRoute[]) {
  // Spreadsheet-safe even if the upstream city field contains a formula prefix.
  const cell = (value: string | number) => `"${String(value).replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""')}"`;
  return ["ZIP,Route,City,Homes,Businesses,Total,Data retrieved,Source", ...routes.map(r =>
    [r.zip, r.id, r.city, r.homes, r.businesses, r.homes + r.businesses, r.fetchedAt, r.source].map(cell).join(","))].join("\r\n");
}
