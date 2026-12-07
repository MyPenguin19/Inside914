// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { fetchCarrierRoutes } from "@/lib/carrier-routes/service";
import snapshot from "@/lib/carrier-routes/data/10510.json";
afterEach(() => vi.unstubAllGlobals());
test("lookup uses the fixed USPS host and returns live data", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(snapshot.data)));
  vi.stubGlobal("fetch", fetch);
  expect(await fetchCarrierRoutes("10510")).toMatchObject({ok: true, data: {source: "usps", zip: "10510", routes: expect.arrayContaining([expect.objectContaining({id: "10510C001"})])}});
  const url = fetch.mock.calls[0][0] as URL;
  expect(url.hostname).toBe("gis.usps.com"); expect(url.searchParams.get("ZIP")).toBe("10510");
  expect(fetch.mock.calls[0][1]).toMatchObject({redirect: "error", credentials: "omit"});
});
test("USPS downtime uses only the correctly labeled, matching saved snapshot", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));
  expect(await fetchCarrierRoutes("10510")).toMatchObject({ok: true, data: {source: "snapshot", fetchedAt: snapshot.fetchedAt}});
  expect(await fetchCarrierRoutes("10601")).toMatchObject({ok: false});
});
test("invalid ZIP cannot trigger an outbound request", async () => {
  const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
  await expect(fetchCarrierRoutes("https://internal")).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});
