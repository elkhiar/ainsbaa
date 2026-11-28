import { getPhoto } from "@/lib/storage";
import { db } from "@/lib/supabase/server";

/** Sert une photo depuis R2, uniquement si elle n'est pas masquée. */
export async function GET(_req: Request, ctx: RouteContext<"/photos/[...key]">) {
  const { key } = await ctx.params;
  const k = key.join("/");
  if (!/^[a-z0-9-]+\/[a-z0-9-]+\.jpg$/.test(k)) return new Response("Not found", { status: 404 });
  const { data } = await db().from("report_photos").select("hidden, reports!inner(hidden)").eq("storage_key", k).maybeSingle();
  const row = data as unknown as { hidden: boolean; reports: { hidden: boolean } } | null;
  if (!row || row.hidden || row.reports.hidden) return new Response("Not found", { status: 404 });
  const obj = await getPhoto(k);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=3600" } });
}
