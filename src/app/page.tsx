import Link from "next/link";
import { getI18n, fmtNum, tpl } from "@/lib/i18n";
import { getStats, listReports } from "@/lib/data";
import { Chevron, Megaphone, Search, Waves } from "@/components/Icons";
import AreaPreview from "@/components/AreaPreview";

export const dynamic = "force-dynamic";
const LAUNCH_THRESHOLD = 50;

export default async function Home() {
  const { t } = await getI18n();
  const [stats, recent] = await Promise.all([getStats(), listReports({ limit: 60 })]);
  const launched = stats.total >= LAUNCH_THRESHOLD;

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <h1>{t.heroTitle}</h1>
          <p>{launched ? tpl(t.heroFactTpl, { total: fmtNum(stats.total), resolved: fmtNum(stats.resolved) }) : t.launchMsg}</p>
          <Link href="/signaler" className="cta">
            <span className="cta-icon"><Megaphone /></span>
            <span style={{ flex: 1 }}>
              <span className="cta-label">{t.report}</span>
              <span className="cta-hint">{t.reportHint}</span>
            </span>
            <Chevron className="flip" />
          </Link>
        </div>
        <Waves />
      </section>

      <main className="page">
        <form action="/suivi" className="card stack">
          <label htmlFor="track" style={{ fontWeight: 600, fontSize: 16 }}>{t.trackTitle}</label>
          <span className="muted" style={{ fontSize: 13, marginTop: -6 }}>{t.trackHint}</span>
          <div className="row">
            <input id="track" name="ref" className="input ref" dir="ltr" placeholder="INC-2026-…" autoCapitalize="characters" autoComplete="off" required style={{ flex: 1, minWidth: 0, height: 48 }} />
            <button className="btn btn-dark" style={{ minHeight: 48 }}><Search />{t.trackBtn}</button>
          </div>
        </form>

        <Link href="/carte" className="card" style={{ padding: 0, overflow: "hidden", textDecoration: "none", color: "inherit", display: "flex", flexDirection: "column" }}>
          <span style={{ background: "#E6ECE3", padding: "14px 14px 6px" }}>
            <AreaPreview points={recent.map((r) => ({ lat: r.lat, lng: r.lng, category: r.category }))} />
          </span>
          <span className="row" style={{ gap: 12, padding: 16 }}>
            <span style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.35 }}>{t.seeAll}</span>
              <span className="muted" style={{ fontSize: 13.5 }}>{t.seeAllSub}</span>
            </span>
            <span style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--action)", color: "#fff", display: "grid", placeItems: "center", flex: "none" }}><Chevron className="flip" /></span>
          </span>
        </Link>
      </main>
    </>
  );
}
