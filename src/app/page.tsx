import Link from "next/link";
import { getI18n, fmtNum, tpl } from "@/lib/i18n";
import { getStats, getCategoryCounts, getRecentlyResolved } from "@/lib/data";
import { CATEGORIES, CAT_STYLE, zoneName } from "@/lib/domain";
import { CatIcon, Chevron, MapIcon, Megaphone, Search, Waves } from "@/components/Icons";
import ZonePicker from "@/components/ZonePicker";

export const dynamic = "force-dynamic";
const LAUNCH_THRESHOLD = 50;

export default async function Home() {
  const { t, lang } = await getI18n();
  const [stats, counts, resolved] = await Promise.all([getStats(), getCategoryCounts(), getRecentlyResolved(6)]);
  const launched = stats.total >= LAUNCH_THRESHOLD;
  const pct = (n: number) => (stats.total ? `${(n / stats.total) * 100}%` : "0%");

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

        {resolved.length > 0 && (
          <section className="section">
            <h2>{t.recentResolved}</h2>
            <div className="hscroll">
              {resolved.map((r) => {
                const before = r.photos.find((p) => p.kind === "initial");
                const after = r.photos.find((p) => p.kind === "after");
                return (
                  <Link key={r.ref} href={`/r/${r.ref}`} className="card" style={{ flex: "none", width: 270, padding: 10, display: "flex", flexDirection: "column", gap: 10, textDecoration: "none", color: "inherit" }}>
                    <span className="grid2" style={{ gap: 6 }}>
                      {[{ p: before, l: t.before, bg: "#E4DFD4", tag: "#13261A" }, { p: after, l: t.after, bg: "#D4E6CC", tag: "#1F4D2B" }].map((x) => (
                        <span key={x.l} style={{ height: 92, borderRadius: 12, background: x.bg, position: "relative", overflow: "hidden" }}>
                          {x.p && <img src={`/photos/${x.p.key}`} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                          <span style={{ position: "absolute", bottom: 6, insetInlineStart: 6, background: x.tag, color: "#fff", fontSize: 11, fontWeight: 600, borderRadius: 6, padding: "1px 7px" }}>{x.l}</span>
                        </span>
                      ))}
                    </span>
                    <span style={{ fontWeight: 600, lineHeight: 1.4 }} dir="auto">{r.title}</span>
                    <span className="meta" style={{ justifyContent: "space-between" }}>
                      <span>{zoneName(r.zone_id, lang) ?? t.zoneUnknown}</span>
                      <span style={{ color: "var(--action)", fontWeight: 600 }}>{t.st_resolved}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {launched && (
          <section className="section">
            <h2>{t.statsTitle}</h2>
            <div className="card stack" style={{ gap: 14 }}>
              <div className="grid3">
                <div><div className="stat-num tabular" style={{ color: "var(--action)" }}>{fmtNum(stats.resolved)}</div><div className="muted" style={{ fontSize: 13 }}>{t.resolved}</div></div>
                <div><div className="stat-num tabular" style={{ color: "var(--blue)" }}>{fmtNum(stats.inProgress)}</div><div className="muted" style={{ fontSize: 13 }}>{t.inProgress}</div></div>
                <div><div className="stat-num tabular" style={{ color: "var(--amber)" }}>{fmtNum(stats.waiting)}</div><div className="muted" style={{ fontSize: 13 }}>{t.waiting}</div></div>
              </div>
              <div className="bar" aria-hidden>
                <span style={{ width: pct(stats.resolved), background: "var(--action)" }} />
                <span style={{ width: pct(stats.inProgress), background: "var(--blue)" }} />
                <span style={{ width: pct(stats.waiting), background: "#C9A65A" }} />
              </div>
            </div>
          </section>
        )}

        <section className="section">
          <h2>{t.catsTitle}</h2>
          <div className="grid2">
            {CATEGORIES.map((c, i) => (
              <Link key={c} href={`/carte?cat=${c}`} className={`tile${i === CATEGORIES.length - 1 ? " tile-wide" : ""}`}>
                <span className="tile-icon" style={{ background: CAT_STYLE[c].tint, color: CAT_STYLE[c].color }}><CatIcon cat={c} /></span>
                <span className="row" style={{ justifyContent: "space-between" }}>
                  <span style={{ fontWeight: 600, lineHeight: 1.3 }}>{t[`cat_${c}`]}</span>
                  <span className="muted tabular" style={{ fontSize: 14 }}>{fmtNum(counts[c] ?? 0)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <div>
            <h2>{t.zonesTitle}</h2>
            <span className="muted" style={{ fontSize: 13.5 }}>{t.zonesHint}</span>
          </div>
          <ZonePicker lang={lang} label={t.zonesTitle} />
        </section>

        <Link href="/carte" className="btn btn-outline btn-block"><MapIcon />{t.seeMap}</Link>
      </main>
    </>
  );
}
