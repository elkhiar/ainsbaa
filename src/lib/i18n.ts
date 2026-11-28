import "server-only";
import { cookies } from "next/headers";
import { DICTS, type Dict } from "./dict";

import type { Lang } from "./lang";
export type { Lang } from "./lang";

export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get("lang")?.value;
  return v === "da" || v === "fr" ? v : "ar";
}

export async function getI18n() {
  const lang = await getLang();
  return { lang, t: DICTS[lang] as Dict, dir: lang === "fr" ? "ltr" : "rtl" } as const;
}

/** Nombre avec espace fine insécable (ne se coupe pas en RTL). */
export function fmtNum(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function tpl(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

const tz = "Africa/Casablanca";
export function fmtDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-MA", { timeZone: tz, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}
