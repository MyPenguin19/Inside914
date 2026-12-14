"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { lookupCarrierRoutes } from "@/app/admin/admin-actions";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Card } from "@/components/ui/primitives";
import { planRoute, routePlanCsv, routeTotals, zipSchema, type PlannedRoute, type RouteLookup } from "@/lib/carrier-routes/model";

const RouteMap = dynamic(() => import("./route-map"), { ssr: false, loading: () => <div>
  <div className="flex h-80 items-center justify-center rounded-xl border border-line bg-background-soft text-muted lg:h-[28rem]" role="status">Loading route map…</div>
  <p className="mt-2 text-xs text-muted">Solid green routes are selected. Use + and − to zoom, or pinch on the map.</p>
</div> });
const number = (value: number) => value.toLocaleString("en-US");
const ordered = (routes: PlannedRoute[]) => [...routes].sort((a, b) => a.id.localeCompare(b.id));

export function RoutePlanner() {
  const [zip, setZip] = useState("10510");
  const [lookup, setLookup] = useState<RouteLookup | null>(null);
  const [selected, setSelected] = useState<PlannedRoute[]>([]);
  const [exported, setExported] = useState("[]");
  const [view, setView] = useState<"map" | "list">("list");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const request = useRef(0);
  const dirty = selected.length > 0 && JSON.stringify(ordered(selected)) !== exported;
  const totals = routeTotals(selected);
  const selectedIds = selected.map(r => r.id);

  useEffect(() => () => { request.current++; }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    const warnOnNavigation = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
      // Leaflet uses fragment links for zoom. These controls keep the current route plan.
      if (link.href === window.location.href || link.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm("Leave this page without exporting your selected routes?")) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", warnOnNavigation, true);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("click", warnOnNavigation, true); };
  }, [dirty]);

  async function search(value: string) {
    const current = ++request.current;
    setZip(value); setMessage(""); setError("");
    if (!zipSchema.safeParse(value).success) { setLoading(false); setError("Enter a five-digit ZIP code."); return; }
    // Download the map code alongside the route lookup, before its result needs it.
    void import("./route-map").catch(() => {});
    setLoading(true);
    try {
      const result = await lookupCarrierRoutes(value);
      if (current !== request.current) return;
      if (!result.ok) { setError(result.message); return; }
      setLookup(result.data);
      setMessage(result.data.routes.length ? `${result.data.routes.length} routes found for ${value}.` : `No carrier routes were found for ${value}. Try another ZIP code.`);
    } catch {
      if (current === request.current) setError("Could not load routes. Check your connection and try again.");
    } finally { if (current === request.current) setLoading(false); }
  }

  const toggle = useCallback((id: string) => {
    if (!lookup) return;
    const route = lookup.routes.find(r => r.id === id);
    if (!route) return;
    setMessage("");
    setSelected(current => current.some(r => r.id === id) ? current.filter(r => r.id !== id) : current.length < 200 ? ordered([...current, planRoute(route, lookup)]) : current);
  }, [lookup]);

  function exportCsv() {
    const url = URL.createObjectURL(new Blob([routePlanCsv(ordered(selected))], {type: "text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url; link.download = "inside914-routes.csv"; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExported(JSON.stringify(ordered(selected)));
    setMessage("Route selections exported as CSV.");
  }

  return <section aria-labelledby="route-planner-title" className="min-w-0 space-y-5">
    <div><h2 id="route-planner-title" className="text-xl font-semibold">Plan mailing routes</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">Look up ZIP codes, compare USPS routes, and export the routes you select. This optional tool works independently of campaigns.</p></div>
    <Card>
      <form onSubmit={e => {e.preventDefault(); void search(zip.trim());}} className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-56"><TextField id="route-zip" label="ZIP code" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={zip} onChange={e => setZip(e.target.value)} /></div>
        <Button type="submit">{loading ? "Searching…" : "Find routes"}</Button>
      </form>
      <div className="mt-3 text-sm" aria-live="polite" aria-atomic="true">{loading ? "Looking up USPS routes…" : message}</div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {lookup && <div className="mt-5 space-y-4" aria-busy={loading}>
        <div><h3 className="font-semibold">Routes in {lookup.zip}</h3>
          <p className="mt-1 text-xs text-muted">{lookup.source === "snapshot" ? `USPS is unavailable. Showing the saved ${new Date(lookup.fetchedAt).toLocaleDateString("en-US", {timeZone: "America/New_York"})} snapshot.` : "Route counts from USPS. Counts and boundaries can change."}</p></div>
        {lookup.routes.length > 0 && <>
          <div className="lg:hidden"><div role="group" aria-label="Route view" className="flex gap-2">
            <Button variant={view === "list" ? "primary" : "secondary"} aria-pressed={view === "list"} onClick={() => setView("list")}>Route list</Button>
            <Button variant={view === "map" ? "primary" : "secondary"} aria-pressed={view === "map"} onClick={() => setView("map")}>Map</Button>
          </div></div>
          <div className="grid min-w-0 gap-5 lg:grid-cols-[1.2fr_1fr]">
            <div className={`${view === "map" ? "block" : "hidden"} min-w-0 lg:block`}><RouteMap routes={lookup.routes} selectedIds={selectedIds} onToggle={toggle} readOnly={loading} /></div>
            <div className={`${view === "list" ? "block" : "hidden"} min-w-0 lg:block`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><span className="text-sm text-muted">{lookup.routes.length} routes</span>
                <Button variant="quiet" disabled={loading || selected.length >= 200} onClick={() => {
                  setSelected(current => ordered([...current, ...lookup.routes.filter(r => !current.some(s => s.id === r.id)).map(r => planRoute(r, lookup))].slice(0, 200))); setMessage("");
                }}>Select all in {lookup.zip}</Button></div>
              <ul aria-label={`Routes in ${lookup.zip}`} className="space-y-2 lg:max-h-[25rem] lg:overflow-y-auto lg:p-1">
                {lookup.routes.map(route => <li key={route.id}><label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${selectedIds.includes(route.id) ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}>
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-accent" checked={selectedIds.includes(route.id)} disabled={loading || (selected.length >= 200 && !selectedIds.includes(route.id))} onChange={() => toggle(route.id)} aria-label={`Route ${route.id}`} />
                  <span className="min-w-0"><span className="block text-sm font-semibold">{route.id}</span><span className="block text-xs text-muted">{route.city}</span>
                    <span className="mt-1 block text-sm">{number(route.homes)} homes · {number(route.businesses)} businesses</span>
                  </span></label></li>)}
              </ul>
            </div>
          </div>
        </>}
      </div>}
    </Card>
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">Selected routes</h3>
        <p className="mt-1 text-sm text-muted">{selected.length} {selected.length === 1 ? "route" : "routes"} selected{dirty ? " · Not exported" : selected.length ? " · Exported" : ""}</p></div></div>
      <dl className="my-4 grid grid-cols-3 gap-2 text-sm"><div><dt className="text-muted">Homes</dt><dd className="mt-1 text-xl font-semibold">{number(totals.homes)}</dd></div><div><dt className="text-muted">Businesses</dt><dd className="mt-1 text-xl font-semibold">{number(totals.businesses)}</dd></div><div><dt className="text-muted">Total addresses</dt><dd className="mt-1 text-xl font-semibold">{number(totals.homes + totals.businesses)}</dd></div></dl>
      <p className="text-xs text-muted">Selections stay on this page until you leave or refresh. Export a CSV to keep them. Counts are planning estimates; this tool does not submit a mailing.</p>
      {selected.length > 0 && <details className="mt-4 rounded-xl border border-line p-3"><summary className="min-h-11 cursor-pointer py-2 text-sm font-medium">Review selected routes</summary>
        <ul className="mt-2 divide-y divide-line">{selected.map(route => <li key={route.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <div><span className="font-medium">{route.id}</span><p className="text-xs text-muted">{number(route.homes)} homes · {number(route.businesses)} businesses · {new Date(route.fetchedAt).toLocaleDateString("en-US", {timeZone: "America/New_York"})}{route.source === "snapshot" ? " snapshot" : ""}</p></div>
          <div className="flex flex-wrap gap-3"><Button variant="quiet" onClick={() => void search(route.zip)} aria-label={`View ZIP ${route.zip} for ${route.id}`}>View ZIP</Button>
          <Button variant="quiet" disabled={loading} onClick={() => {setSelected(current => current.filter(r => r.id !== route.id)); setMessage("");}} aria-label={`Remove route ${route.id}`}>Remove</Button></div>
        </li>)}</ul>
      </details>}
      {selected.length >= 200 && <p className="mt-3 text-sm text-warning">This plan has reached its limit of 200 routes.</p>}
      <div className="mt-5 flex flex-wrap gap-3"><Button onClick={exportCsv} disabled={!selected.length}>Export CSV</Button>
        <Button variant="quiet" disabled={!selected.length} onClick={() => {setSelected([]); setMessage("");}}>Clear selection</Button></div>
    </Card>
  </section>;
}
