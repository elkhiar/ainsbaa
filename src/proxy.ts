import { NextResponse, type NextRequest } from "next/server";

/** Attribue un identifiant d'appareil anonyme (une confirmation par appareil et par dossier). */
export function proxy(req: NextRequest) {
  const res = NextResponse.next();
  if (!req.cookies.get("did")) {
    res.cookies.set("did", crypto.randomUUID(), { httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 730, path: "/" });
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|photos/|crest.png|favicon.ico).*)"],
};
