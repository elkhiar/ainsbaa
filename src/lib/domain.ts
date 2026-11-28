export const CATEGORIES = ["road", "light", "clean", "green", "water"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CAT_STYLE: Record<Category, { color: string; tint: string }> = {
  road: { color: "#7A4E24", tint: "#F2E8DC" },
  light: { color: "#7D5C00", tint: "#F7EDCF" },
  clean: { color: "#2C5B60", tint: "#DFEBEB" },
  green: { color: "#2D6E2B", tint: "#E1EEDB" },
  water: { color: "#1D5E9E", tint: "#E0EAF4" },
};

export const STATUSES = ["received", "review", "planned", "intervention", "resolved", "out_of_scope"] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_FLOW: Status[] = ["received", "review", "planned", "intervention", "resolved"];

export const STATUS_STYLE: Record<Status, { bg: string; fg: string }> = {
  received: { bg: "#EAE7DD", fg: "#3F4A43" },
  review: { bg: "#F8ECD2", fg: "#7A5200" },
  planned: { bg: "#E0E9F3", fg: "#18467A" },
  intervention: { bg: "#F9E2DC", fg: "#9A2E1C" },
  resolved: { bg: "#E1EEDB", fg: "#1F4D2B" },
  out_of_scope: { bg: "#ECE8DD", fg: "#55635A" },
};

/** Messages publics pré-rédigés que l'agent peut choisir (traduits via le dictionnaire). */
export const PUBLIC_MESSAGE_KEYS = [
  "msg_planned_week", "msg_planned_15d", "msg_planned_month", "msg_no_timeline",
  "msg_already_resolved", "msg_duplicate", "upd_out_of_scope",
] as const;

export const ZONES = [
  { id: "ain-sebaa", num: 1, ar: "عين السبع", fr: "Aïn Sebaâ" },
  { id: "beausite", num: 2, ar: "بوسيت", fr: "Beausite" },
  { id: "bel-air", num: 3, ar: "بيل إير", fr: "Bel Air" },
  { id: "chaabi", num: 4, ar: "الشعبي", fr: "Chaâbi" },
  { id: "dar-lamane", num: 5, ar: "دار لمان", fr: "Dar Lamane" },
  { id: "hay-smara", num: 6, ar: "حي السمارة", fr: "Hay Smara" },
  { id: "oukacha", num: 7, ar: "المنطقة الصناعية عكاشة", fr: "Zone Industrielle Oukacha" },
] as const;

export function zoneName(id: string | null | undefined, lang: string): string | null {
  const z = ZONES.find((z) => z.id === id);
  return z ? (lang === "fr" ? z.fr : z.ar) : null;
}

export const REF_RE = /^INC-\d{4}-[A-HJ-NP-Z2-9]{8}$/;

/** Normalise un numéro marocain vers +2126XXXXXXXX ; null si invalide. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+212")) d = d.slice(4);
  else if (d.startsWith("00212")) d = d.slice(5);
  else if (d.startsWith("212") && d.length === 12) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return /^[5-7]\d{8}$/.test(d) ? "+212" + d : null;
}
