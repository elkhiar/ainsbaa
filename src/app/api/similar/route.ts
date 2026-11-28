import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase/server";
import { CATEGORIES } from "@/lib/domain";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const lat = Number(p.get("lat")), lng = Number(p.get("lng")), cat = p.get("cat") ?? "";
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !(CATEGORIES as readonly string[]).includes(cat)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const { data, error } = await db().rpc("nearby_similar", { p_lat: lat, p_lng: lng, p_category: cat });
  if (error) return NextResponse.json({ error: "error" }, { status: 500 });
  return NextResponse.json({ items: data ?? [] });
}
