import Link from "next/link";
import { CatIcon } from "./Icons";
import { CAT_STYLE, STATUS_STYLE, zoneName } from "@/lib/domain";
import type { PublicReport, Photo } from "@/lib/data";
import type { Dict } from "@/lib/dict";

export default function ReportItem({ r, t, lang, photo }: { r: PublicReport; t: Dict; lang: string; photo?: Photo }) {
  const c = CAT_STYLE[r.category];
  const s = STATUS_STYLE[r.status];
  return (
    <Link href={`/r/${r.ref}`} className="item">
      <span className="thumb" style={{ background: c.tint, color: c.color }}>
        {photo ? <img src={`/photos/${photo.key}`} alt="" loading="lazy" /> : <CatIcon cat={r.category} />}
      </span>
      <span style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0, flex: 1 }}>
        <span style={{ fontWeight: 600, lineHeight: 1.4 }} dir="auto">{r.title}</span>
        <span className="meta">
          <span className="pill" style={{ background: s.bg, color: s.fg, fontSize: 12 }}>{t[`st_${r.status}` as keyof Dict]}</span>
          <span>{zoneName(r.zone_id, lang) ?? t.zoneUnknown}</span>
          <span>· {r.confirmations} {t.confirmations}</span>
        </span>
      </span>
    </Link>
  );
}
