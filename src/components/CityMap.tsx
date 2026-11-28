"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import "maplibre-gl/dist/maplibre-gl.css";
import { AIN_SEBAA_CENTER, MAP_STYLE } from "@/lib/geo";
import { CAT_STYLE } from "@/lib/domain";

export type MapPoint = { ref: string; category: keyof typeof CAT_STYLE; lat: number; lng: number; title: string };

/** Carte publique : signalements colorés par catégorie, regroupés quand ils sont nombreux. */
export default function CityMap({ points, boundary, label }: { points: MapPoint[]; boundary: GeoJSON.MultiPolygon | null; label: string }) {
  const el = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    let map: import("maplibre-gl").Map | null = null;
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !el.current) return;
      const m = new maplibre.Map({ container: el.current, style: MAP_STYLE, center: AIN_SEBAA_CENTER, zoom: 13, attributionControl: { compact: true } });
      map = m;
      m.addControl(new maplibre.NavigationControl({ showCompass: false }), "bottom-right");
      m.addControl(new maplibre.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), "bottom-right");
      m.on("load", () => {
        if (boundary) {
          m.addSource("boundary", { type: "geojson", data: { type: "Feature", properties: {}, geometry: boundary } });
          m.addLayer({ id: "boundary-fill", type: "fill", source: "boundary", paint: { "fill-color": "#1F4D2B", "fill-opacity": 0.05 } });
          m.addLayer({ id: "boundary-line", type: "line", source: "boundary", paint: { "line-color": "#1F4D2B", "line-width": 2.5 } });
          const b = new maplibre.LngLatBounds();
          boundary.coordinates.forEach((p) => p[0].forEach((c) => b.extend(c as [number, number])));
          m.fitBounds(b, { padding: 24, duration: 0 });
        }
        m.addSource("reports", {
          type: "geojson",
          cluster: true, clusterRadius: 40, clusterMaxZoom: 16,
          data: { type: "FeatureCollection", features: points.map((p) => ({ type: "Feature", properties: { ref: p.ref, color: CAT_STYLE[p.category].color }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } })) },
        });
        m.addLayer({ id: "clusters", type: "circle", source: "reports", filter: ["has", "point_count"], paint: { "circle-color": "#13261A", "circle-radius": ["step", ["get", "point_count"], 16, 10, 20, 50, 26], "circle-stroke-color": "#fff", "circle-stroke-width": 3 } });
        m.addLayer({ id: "cluster-count", type: "symbol", source: "reports", filter: ["has", "point_count"], layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 13, "text-font": ["Noto Sans Bold"] }, paint: { "text-color": "#fff" } });
        m.addLayer({ id: "points", type: "circle", source: "reports", filter: ["!", ["has", "point_count"]], paint: { "circle-color": ["get", "color"], "circle-radius": 10, "circle-stroke-color": "#fff", "circle-stroke-width": 3 } });
        m.on("click", "clusters", async (e) => {
          const f = e.features?.[0];
          if (!f) return;
          const src = m.getSource("reports") as import("maplibre-gl").GeoJSONSource;
          const zoom = await src.getClusterExpansionZoom(f.properties.cluster_id as number);
          m.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom });
        });
        m.on("click", "points", (e) => { const ref = e.features?.[0]?.properties?.ref; if (ref) router.push(`/r/${ref}?from=carte`); });
        for (const l of ["clusters", "points"]) {
          m.on("mouseenter", l, () => (m.getCanvas().style.cursor = "pointer"));
          m.on("mouseleave", l, () => (m.getCanvas().style.cursor = ""));
        }
      });
    })();
    return () => { cancelled = true; map?.remove(); };
  }, [points, boundary, router]);

  return <div className="map" style={{ height: 360 }} role="region" aria-label={label}><div ref={el} style={{ position: "absolute", inset: 0 }} /></div>;
}
