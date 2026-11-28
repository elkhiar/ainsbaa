import { NextResponse, type NextRequest } from "next/server";
import { REF_RE } from "@/lib/domain";

/** Formulaire « Suivre mon dossier » : normalise la référence saisie puis redirige vers la fiche. */
export function GET(req: NextRequest) {
  const compact = (req.nextUrl.searchParams.get("ref") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = /^INC(\d{4})([A-Z0-9]{8})$/.exec(compact);
  const ref = m ? `INC-${m[1]}-${m[2]}` : "";
  return NextResponse.redirect(new URL(REF_RE.test(ref) ? `/r/${ref}` : "/r/introuvable", req.url), 303);
}
