import { NextResponse } from "next/server";
import { db } from "@/lib/supabase/server";
import { deviceId } from "@/lib/device";
import { REF_RE } from "@/lib/domain";

/** « Signaler un contenu inapproprié » : enregistré pour les agents (modération après publication). */
export async function POST(_req: Request, ctx: RouteContext<"/api/reports/[ref]/flag">) {
  const { ref } = await ctx.params;
  if (!REF_RE.test(ref)) return NextResponse.json({ error: "bad_ref" }, { status: 400 });
  const { data: r } = await db().from("reports").select("id").eq("ref", ref).maybeSingle();
  if (!r) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await db().from("content_flags").upsert({ report_id: r.id, device_id: await deviceId() }, { onConflict: "report_id,device_id", ignoreDuplicates: true });
  return NextResponse.json({ ok: true });
}
