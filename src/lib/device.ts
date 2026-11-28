import "server-only";
import { cookies } from "next/headers";

/** Identifiant d'appareil posé par proxy.ts ; on le crée ici si la requête arrive sans. */
export async function deviceId(): Promise<string> {
  const jar = await cookies();
  let id = jar.get("did")?.value;
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
    id = crypto.randomUUID();
    jar.set("did", id, { httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 730, path: "/" });
  }
  return id;
}
