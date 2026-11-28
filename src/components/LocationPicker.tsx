"use client";
import { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MLMap } from "maplibre-gl";
import { AIN_SEBAA_CENTER, MAP_STYLE, inMultiPolygon } from "@/lib/geo";
import { Check, Pin, Search } from "./Icons";

export type LatLng = { lat: number; lng: number };

type Props = {
  boundary: GeoJSON.MultiPolygon | null;
  initial: LatLng | null;
  locateRequest: number; // incrémenté pour demander la géolocalisation
  showSearch: boolean;
  onChange: (p: LatLng, inside: boolean) => void;
  onLocateError: () => void;
  labels: { searchPh: string; searchBtn: string; pinHint: string; inZone: string; outside: string; locating: string };
};

export default function LocationPicker({ boundary, initial, locateRequest, showSearch, onChange, onLocateError, labels }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const [inside, setInside] = useState(true);
  const [locating, setLocating] = useState(false);
  const [q, setQ] = useState("");
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !el.current) return;
      const m = new maplibre.Map({
        container: el.current,
        style: MAP_STYLE,
        center: initial ? [initial.lng, initial.lat] : AIN_SEBAA_CENTER,
        zoom: initial ? 17 : 13.5,
        attributionControl: { compact: true },
      });
      map.current = m;
      m.addControl(new maplibre.NavigationControl({ showCompass: false }), "bottom-right");
      m.on("load", () => {
        if (boundary) {
          m.addSource("boundary", { type: "geojson", data: { type: "Feature", properties: {}, geometry: boundary } });
          m.addLayer({ id: "boundary-line", type: "line", source: "boundary", paint: { "line-color": "#1F4D2B", "line-width": 2.5, "line-dasharray": [2, 1.5] } });
        }
      });
      const report = () => {
        const c = m.getCenter();
        const ok = inMultiPolygon(c.lng, c.lat, boundary);
        setInside(ok);
        cb.current({ lat: c.lat, lng: c.lng }, ok);
      };
      m.on("moveend", report);
      report();
    })();
    return () => { cancelled = true; map.current?.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!locateRequest) return;
    if (!navigator.geolocation) return onLocateError();
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLocating(false); map.current?.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 17.5 }); },
      () => { setLocating(false); onLocateError(); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locateRequest]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    // Recherche limitée au secteur d'Aïn Sebaâ (Nominatim / OpenStreetMap, usage modéré).
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&bounded=1&viewbox=-7.60,33.64,-7.48,33.57&q=${encodeURIComponent(q + ", Casablanca")}`;
    const r = await fetch(url, { headers: { "Accept-Language": "fr,ar" } }).catch(() => null);
    const j = r && r.ok ? ((await r.json()) as { lat: string; lon: string }[]) : [];
    if (j[0]) map.current?.flyTo({ center: [Number(j[0].lon), Number(j[0].lat)], zoom: 17 });
  }

  return (
    <div className="stack">
      {showSearch && (
        <form onSubmit={search} className="row">
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.searchPh} aria-label={labels.searchPh} style={{ flex: 1, minWidth: 0 }} />
          <button className="btn btn-dark" style={{ minHeight: 50 }}><Search />{labels.searchBtn}</button>
        </form>
      )}
      <div className="map" style={{ height: 300 }}>
        <div ref={el} style={{ position: "absolute", inset: 0 }} />
        <span className="map-pin"><Pin /></span>
        <span className="map-badge" style={{ color: inside ? "var(--action)" : "#9A2E1C", display: "flex", gap: 5, alignItems: "center" }}>
          {locating ? labels.locating : inside ? <><Check size={14} />{labels.inZone}</> : labels.outside}
        </span>
        <span style={{ position: "absolute", bottom: 10, insetInlineStart: 10, zIndex: 2, background: "rgba(19,38,26,.82)", color: "#fff", borderRadius: 10, padding: "6px 10px", fontSize: 12.5, maxWidth: "70%" }}>{labels.pinHint}</span>
      </div>
    </div>
  );
}
