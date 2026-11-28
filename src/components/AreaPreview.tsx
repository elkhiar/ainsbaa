import { CAT_STYLE, type Category } from "@/lib/domain";

// Aperçu schématique des quartiers (d'après la carte de l'arrondissement) avec les derniers signalements.
const SHAPES = [
  "5,145 48,140 48,118 62,116 110,95 205,45 240,40 210,75 240,160 212,165 330,168 258,198 250,222 230,225 172,240 135,240 125,228 20,225",
  "240,40 330,38 395,5 395,28 380,35 380,62 410,62 445,110 452,155 445,180 478,193 400,180 330,168 212,165 240,160 210,75",
  "330,168 400,180 478,193 530,195 470,235 365,285 355,280 345,268 300,272 290,250 270,245 258,245 258,198",
  "258,245 270,245 290,250 300,272 345,268 355,280 365,285 290,330 262,326 258,320",
  "172,240 230,225 250,222 258,198 258,245 230,250 175,262",
  "115,280 175,262 230,250 258,245 258,320 240,310 205,300 195,310 130,325",
  "135,240 172,240 175,262 140,268",
];
// Emprise approximative du schéma (lng/lat), pour y placer les points.
const BOX = { w: -7.585, e: -7.500, n: 33.625, s: 33.582 };

export default function AreaPreview({ points }: { points: { lat: number; lng: number; category: Category }[] }) {
  const pts = points
    .map((p) => ({ x: ((p.lng - BOX.w) / (BOX.e - BOX.w)) * 540, y: ((BOX.n - p.lat) / (BOX.n - BOX.s)) * 340, c: CAT_STYLE[p.category].color }))
    .filter((p) => p.x > 0 && p.x < 540 && p.y > 0 && p.y < 340);
  return (
    <svg viewBox="0 0 540 340" width="100%" aria-hidden style={{ display: "block" }}>
      {SHAPES.map((s, i) => <polygon key={i} points={s} fill="#CFE0C7" stroke="#fff" strokeWidth={3} />)}
      {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={10} fill={p.c} stroke="#fff" strokeWidth={4} />)}
    </svg>
  );
}
