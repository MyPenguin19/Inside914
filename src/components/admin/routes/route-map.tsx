"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./route-map.css";
import type { CarrierRoute } from "@/lib/carrier-routes/model";

export default function RouteMap({ routes, selectedIds, onToggle, readOnly }: {
  routes: CarrierRoute[]; selectedIds: string[]; onToggle: (id: string) => void; readOnly: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pendingBounds = useRef<L.LatLngBounds | null>(null);
  const lines = useRef(new Map<string, L.Polyline>());
  const [tileError, setTileError] = useState(false);
  const toggle = useEffectEvent((id: string) => { if (!readOnly) onToggle(id); });
  const resizeMap = useEffectEvent(() => {
    const instance = map.current;
    const element = container.current;
    // The mobile list initially hides the map. Leaflet cannot fit routes until
    // the container has a size; defer that fit, without undoing later user zoom.
    if (!instance || !element?.clientWidth || !element.clientHeight) return;
    instance.invalidateSize({ animate: false });
    if (pendingBounds.current) {
      instance.fitBounds(pendingBounds.current, {padding: [24, 24], maxZoom: 15, animate: false});
      pendingBounds.current = null;
    }
  });

  useEffect(() => {
    if (!container.current) return;
    const instance = L.map(container.current, { center: [41.14, -73.84], zoom: 12, zoomControl: false,
      preferCanvas: false, scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false });
    map.current = instance;
    L.control.zoom({position: "topright"}).addTo(instance);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 16, attribution: "Tiles © Esri — Esri, HERE, Garmin, OpenStreetMap contributors",
    }).on("tileerror", () => setTileError(true)).addTo(instance);
    const observer = new ResizeObserver(() => resizeMap());
    observer.observe(container.current);
    return () => { observer.disconnect(); instance.remove(); map.current = null; pendingBounds.current = null; };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !container.current) return;
    const styles = getComputedStyle(container.current);
    const color = styles.getPropertyValue("--info").trim();
    const group = L.layerGroup().addTo(instance);
    const routeLines = new Map<string, L.Polyline>();
    for (const route of routes) {
      const line = L.polyline(route.paths, { color, weight: 4, opacity: 0.8 }).addTo(group);
      const hit = L.polyline(route.paths, { weight: 18, opacity: 0 }).addTo(group);
      const tip = document.createElement("span");
      tip.textContent = `${route.id} · ${route.homes.toLocaleString("en-US")} homes · ${route.businesses.toLocaleString("en-US")} businesses`;
      hit.bindTooltip(tip, {sticky: true}).on("click", () => toggle(route.id));
      routeLines.set(route.id, line);
    }
    lines.current = routeLines;
    const points = routes.flatMap(route => route.paths.flat());
    pendingBounds.current = points.length ? L.latLngBounds(points) : null;
    resizeMap();
    return () => { group.remove(); lines.current.clear(); };
  }, [routes]);

  useEffect(() => {
    if (!container.current) return;
    const styles = getComputedStyle(container.current);
    const selected = new Set(selectedIds);
    for (const [id, line] of lines.current) {
      const active = selected.has(id);
      line.setStyle({color: styles.getPropertyValue(active ? "--accent" : "--info").trim(), weight: active ? 7 : 4, opacity: active ? 1 : 0.65, dashArray: active ? undefined : "7 5"});
    }
  }, [routes, selectedIds]);

  return <div>
    <div ref={container} role="region" aria-label="USPS carrier route map. Use the route list to select routes with a keyboard."
      className="carrier-route-map relative z-0 h-80 w-full rounded-xl border border-line lg:h-[28rem]" />
    <p className="mt-2 text-xs text-muted">Solid green routes are selected. Use + and − to zoom, or pinch on the map.</p>
    {tileError && <p role="status" className="mt-2 text-sm text-warning">The street background could not load. You can still use the route list.</p>}
  </div>;
}
