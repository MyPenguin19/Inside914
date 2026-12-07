import "server-only";
import { parseUspsRoutes, zipSchema, type LookupResult } from "./model";

export async function fetchCarrierRoutes(zip: string): Promise<LookupResult> {
  zipSchema.parse(zip);
  const url = new URL("https://gis.usps.com/arcgis/rest/services/EDDM/selectZIP/GPServer/routes/execute");
  url.search = new URLSearchParams({ f: "json", "env:outSR": "4326", ZIP: zip, Rte_Box: "R", UserName: "EDDM" }).toString();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: "error", credentials: "omit", cache: "no-store" });
    if (!response.ok) throw new Error("USPS lookup unavailable");
    const routes = parseUspsRoutes(await response.json(), zip);
    return { ok: true, data: { zip, routes, source: "usps", fetchedAt: new Date().toISOString() } };
  } catch {
    // Only this ZIP has a supplied offline snapshot; never substitute it for another area.
    if (zip === "10510") {
      const { default: snapshot } = await import("./data/10510.json");
      return { ok: true, data: { zip, routes: parseUspsRoutes(snapshot.data, zip), source: "snapshot", fetchedAt: snapshot.fetchedAt } };
    }
    return { ok: false, message: "USPS route data is unavailable right now. Your route plan is unchanged. Please try again." };
  }
}
