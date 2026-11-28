import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n, fmtDate } from "@/lib/i18n";
import { getReport } from "@/lib/data";
import { CAT_STYLE, REF_RE, STATUS_FLOW, STATUS_STYLE, zoneName } from "@/lib/domain";
import type { Dict } from "@/lib/dict";
import { Back, CatIcon } from "@/components/Icons";
import ConfirmButton from "@/components/ConfirmButton";
import FlagLink from "@/components/FlagLink";

export const dynamic = "force-dynamic";

async function load(ref: string) {
  return REF_RE.test(ref) ? getReport(ref) : null;
}

export async function generateMetadata({ params }: PageProps<"/r/[ref]">): Promise<Metadata> {
  const { ref } = await params;
  const r = await load(ref);
  if (!r) return { title: "—" };
  const { t } = await getI18n();
  const photo = r.photos.find((p) => p.kind === "initial");
  return {
    title: r.title,
    description: `${t[`st_${r.status}` as keyof Dict]} · ${r.landmark}`,
    openGraph: { title: r.title, description: `${t[`st_${r.status}` as keyof Dict]} · ${r.ref}`, images: photo ? [`/photos/${photo.key}`] : ["/crest.png"] },
  };
}

export default async function ReportPage({ params, searchParams }: PageProps<"/r/[ref]">) {
  const { ref } = await params;
  const sp = await searchParams;
  const { t, lang } = await getI18n();
  if (ref === "introuvable") {
    return (
      <main className="page">
        <p className="notice" style={{ background: "#F9E2DC", color: "#9A2E1C" }}>{t.err_notfound}</p>
        <Link href="/" className="btn btn-outline">{t.backHome}</Link>
      </main>
    );
  }
  const r = await load(ref);
  if (!r) notFound();

  const c = CAT_STYLE[r.category];
  const s = STATUS_STYLE[r.status];
  const initial = r.photos.filter((p) => p.kind === "initial");
  const after = r.photos.filter((p) => p.kind === "after");
  const idx = STATUS_FLOW.indexOf(r.status);
  const service = r.service ? (lang === "fr" ? r.service.name_fr : lang === "da" ? r.service.name_da : r.service.name_ar) : t.unassigned;
  const update = r.public_message ?? (r.public_message_key ? t[r.public_message_key as keyof Dict] : null) ?? t[`upd_${r.status}` as keyof Dict];

  return (
    <main className="page page-tight">
      <Link href={sp.from === "carte" ? "/carte" : "/"} className="back"><Back className="flip" />{t.back}</Link>
      {sp.confirmed === "1" && <p className="notice">{t.thanks}</p>}
      {r.duplicate_of_ref && (
        <p className="notice" style={{ background: "#E0E9F3", color: "#18467A" }}>
          {t.duplicateOf} <Link href={`/r/${r.duplicate_of_ref}`} className="ref">{r.duplicate_of_ref}</Link>
        </p>
      )}

      {initial.length > 0 ? (
        <div className="hscroll">
          {initial.map((p) => <img key={p.key} src={`/photos/${p.key}`} alt={t.photo} className="photo-main" style={{ flex: "none", width: initial.length > 1 ? "85%" : "100%" }} />)}
        </div>
      ) : (
        <div className="photo-main" style={{ background: c.tint, color: c.color, display: "grid", placeItems: "center", aspectRatio: "16 / 7" }}><CatIcon cat={r.category} size={40} /></div>
      )}

      <div className="row" style={{ flexWrap: "wrap" }}>
        <span className="pill" style={{ background: c.tint, color: c.color }}>{t[`cat_${r.category}`]}</span>
        <span className="pill" style={{ background: s.bg, color: s.fg }}>{t[`st_${r.status}` as keyof Dict]}</span>
        <span className="ref muted" style={{ fontSize: 13 }}>{r.ref}</span>
      </div>
      <h1 style={{ fontSize: 22, lineHeight: 1.4 }} dir="auto">{r.title}</h1>
      {r.description && <p style={{ lineHeight: 1.65, whiteSpace: "pre-line" }} dir="auto">{r.description}</p>}

      <div className="card" style={{ padding: "4px 14px" }}>
        <div className="kv"><span className="muted">{t.locL}</span><b dir="auto">{zoneName(r.zone_id, lang) ?? t.zoneUnknown} · {r.landmark}</b></div>
        <div className="kv"><span className="muted">{t.createdL}</span><b className="tabular" dir="ltr">{fmtDate(r.created_at)}</b></div>
        <div className="kv"><span className="muted">{t.serviceL}</span><b>{r.status === "out_of_scope" && r.externalBody ? `${t.transmittedTo} ${lang === "fr" ? r.externalBody.name_fr : r.externalBody.name_ar}` : service}</b></div>
      </div>

      <ConfirmButton ref_={r.ref} initial={r.confirmations} labels={{ concerned: t.concerned, done: t.concernedDone, count: t.confirmations, error: t.err_generic }} />

      {r.status !== "out_of_scope" && (
        <div className="card stack">
          <h2 style={{ fontSize: 16 }}>{t.statusL}</h2>
          <ol className="timeline">
            {STATUS_FLOW.map((k, i) => {
              const done = i <= idx, cur = i === idx;
              return (
                <li key={k} style={{ flexDirection: "column", gap: 0 }}>
                  <span className="row" style={{ gap: 12 }}>
                    <span className="tl-dot" style={{ borderColor: done ? "var(--action)" : undefined, background: done && !cur ? "var(--action)" : "#fff" }} />
                    <span style={{ fontWeight: cur ? 700 : 500, color: done ? "var(--ink)" : "#6B746D" }}>{t[`st_${k}` as keyof Dict]}</span>
                  </span>
                  {i < STATUS_FLOW.length - 1 && <span className="tl-line" style={{ background: i < idx ? "var(--action)" : undefined }} />}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="card stack" style={{ background: "#E0E9F3", border: 0, gap: 6 }}>
        <span style={{ fontWeight: 600, color: "#18467A", fontSize: 14 }}>{t.updateL}</span>
        <span dir="auto">{update}</span>
      </div>

      {after.length > 0 && (
        <div className="stack">
          <h2 style={{ fontSize: 16 }}>{t.after}</h2>
          {after.map((p) => <img key={p.key} src={`/photos/${p.key}`} alt={t.after} className="photo-main" />)}
        </div>
      )}

      <FlagLink ref_={r.ref} label={t.flag} thanks={t.flagged} />
    </main>
  );
}
