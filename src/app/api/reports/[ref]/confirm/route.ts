import { NextResponse } from "next/server";
import { db } from "@/lib/supabase/server";
import { deviceId } from "@/lib/device";
import { REF_RE } from "@/lib/domain";

export async function POST(_req: Request, ctx: RouteContext<"/api/reports/[ref]/confirm">) {
  const { ref } = await ctx.params;
  if (!REF_RE.test(ref)) return NextResponse.json({ error: "bad_ref" }, { status: 400 });
  const did = await deviceId();
  const { data, error } = await db().rpc("confirm_report", { p_ref: ref, p_device: did });
  if (error) return NextResponse.json({ error: error.message.includes("not_found") ? "not_found" : "error" }, { status: error.message.includes("not_found") ? 404 : 500 });
  if (data === null) {
    // Déjà confirmé depuis cet appareil : on renvoie le total actuel.
    const { data: row } = await db().from("public_reports").select("confirmations").eq("ref", ref).single();
    return NextResponse.json({ confirmations: row?.confirmations ?? 0, already: true });
  }
  return NextResponse.json({ confirmations: data });
}
