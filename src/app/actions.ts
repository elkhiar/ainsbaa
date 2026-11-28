"use server";
import { cookies } from "next/headers";

export async function setLang(lang: string) {
  if (!["ar", "da", "fr"].includes(lang)) return;
  (await cookies()).set("lang", lang, { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax" });
}
