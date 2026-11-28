import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/lib/i18n";
import { getBoundary, getPhotosFor, listReports } from "@/lib/data";
import { CATEGORIES, CAT_STYLE, ZONES, zoneName } from "@/lib/domain";
import CityMap from "@/components/CityMap";
import ReportItem from "@/components/ReportItem";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Carte · الخريطة" };

export default async function MapPage({ searchParams }: PageProps<"/carte">) {
  const sp = await searchParams;
  const cat = typeof sp.cat === "string" && (CATEGORIES as readonly string[]).includes(sp.cat) ? sp.cat : undefined;
  const zone = typeof sp.zone === "string" && ZONES.some((z) => z.id === sp.zone) ? sp.zone : undefined;
  const { t, lang } = await getI18n();
  const [reports, boundary] = await Promise.all([listReports({ category: cat, zone }), getBoundary()]);
  const shown = reports.slice(0, 40);
  const photos = await getPhotosFor(shown.map((r) => r.ref));
  const q = (o: { cat?: string; zone?: string }) => {
    const p = new URLSearchParams();
    if (o.cat) p.set("cat", o.cat);
    if (o.zone) p.set("zone", o.zone);
    const s = p.toString();
    return s ? `/carte?${s}` : "/carte";
  };

  return (
    <main className="page page-tight" style={{ paddingTop: 14 }}>
      <h1 className="sr-only">{t.mapTitle}</h1>
      <nav className="chips" aria-label={t.catsTitle}>
        <Link href={q({ zone })} className="chip" aria-current={!cat}><span className="dot" style={{ background: "#13261A" }} />{t.all}</Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={q({ cat: c, zone })} className="chip" aria-current={cat === c}><span className="dot" style={{ background: CAT_STYLE[c].color }} />{t[`cat_${c}`]}</Link>
        ))}
      </nav>
      <div className="row" style={{ flexWrap: "wrap", fontSize: 13 }}>
        <span className="muted">{t.zoneL} :</span>
        <span className="pill" style={{ background: "#CFE0C7" }}>{zone ? zoneName(zone, lang) : t.allZones}</span>
        {zone && <Link href={q({ cat })} style={{ fontWeight: 600, minHeight: 36, display: "inline-flex", alignItems: "center" }}>{t.allZones}</Link>}
      </div>
      <CityMap points={reports.map((r) => ({ ref: r.ref, category: r.category, lat: r.lat, lng: r.lng, title: r.title }))} boundary={boundary} label={t.mapTitle} />
      <h2 style={{ fontSize: 18, marginTop: 6 }}>{t.listTitle}</h2>
      {shown.length === 0 && <p className="muted">{t.none}</p>}
      {shown.map((r) => <ReportItem key={r.ref} r={r} t={t} lang={lang} photo={photos[r.ref]?.find((p) => p.kind === "initial")} />)}
    </main>
  );
}
