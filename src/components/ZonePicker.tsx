import Link from "next/link";
import { ZONES } from "@/lib/domain";

// Schéma des quartiers (repris de la carte fournie par l'arrondissement) : sert de sélecteur, pas de carte exacte.
const SHAPES: Record<string, string> = {
  "oukacha": "5,145 48,140 48,118 62,116 110,95 205,45 240,40 210,75 240,160 212,165 330,168 258,198 250,222 230,225 172,240 135,240 125,228 20,225",
  "ain-sebaa": "240,40 330,38 395,5 395,28 380,35 380,62 410,62 445,110 452,155 445,180 478,193 400,180 330,168 212,165 240,160 210,75",
  "beausite": "330,168 400,180 478,193 530,195 470,235 365,285 355,280 345,268 300,272 290,250 270,245 258,245 258,198",
  "bel-air": "258,245 270,245 290,250 300,272 345,268 355,280 365,285 290,330 262,326 258,320",
  "chaabi": "172,240 230,225 250,222 258,198 258,245 230,250 175,262",
  "dar-lamane": "115,280 175,262 230,250 258,245 258,320 240,310 205,300 195,310 130,325",
  "hay-smara": "135,240 172,240 175,262 140,268",
};
const LABELS: Record<string, [number, number, number]> = {
  "ain-sebaa": [330, 110, 15], "beausite": [420, 215, 15], "bel-air": [312, 300, 15], "chaabi": [225, 244, 13],
  "dar-lamane": [190, 290, 15], "hay-smara": [155, 258, 12], "oukacha": [130, 180, 15],
};

export default function ZonePicker({ lang, label }: { lang: string; label: string }) {
  return (
    <div className="card" style={{ padding: 12 }}>
      <svg viewBox="0 0 540 340" width="100%" role="img" aria-label={label} style={{ display: "block" }}>
        {ZONES.map((z) => (
          <a key={z.id} href={`/carte?zone=${z.id}`} aria-label={lang === "fr" ? z.fr : z.ar}>
            <polygon points={SHAPES[z.id]} fill="#CFE0C7" stroke="#fff" strokeWidth={3} />
            <text x={LABELS[z.id][0]} y={LABELS[z.id][1]} textAnchor="middle" fontSize={LABELS[z.id][2]} fontWeight={700} fill="#13261A">{z.num}</text>
          </a>
        ))}
      </svg>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
        {ZONES.map((z) => (
          <Link key={z.id} href={`/carte?zone=${z.id}`} className="chip" style={{ background: "var(--bg)", fontSize: 13 }}>
            <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#CFE0C7", fontSize: 11, display: "grid", placeItems: "center" }}>{z.num}</span>
            {lang === "fr" ? z.fr : z.ar}
          </Link>
        ))}
      </div>
    </div>
  );
}
