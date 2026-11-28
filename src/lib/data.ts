import "server-only";
import { db } from "./supabase/server";
import type { Category, Status } from "./domain";

export type PublicReport = {
  ref: string;
  category: Category;
  title: string;
  description: string;
  landmark: string;
  lat: number;
  lng: number;
  zone_id: string | null;
  status: Status;
  service_id: number | null;
  external_body_id: number | null;
  public_message: string | null;
  public_message_key: string | null;
  confirmations: number;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  duplicate_of_ref: string | null;
};

export type Photo = { key: string; kind: "initial" | "after" };
export type Service = { id: number; key: string; name_ar: string; name_da: string; name_fr: string };

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export async function getStats() {
  const rows = check(await db().rpc("public_stats")) as { total: number; resolved: number; in_progress: number; waiting: number }[];
  const r = rows[0] ?? { total: 0, resolved: 0, in_progress: 0, waiting: 0 };
  return { total: Number(r.total), resolved: Number(r.resolved), inProgress: Number(r.in_progress), waiting: Number(r.waiting) };
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  const rows = check(await db().rpc("category_counts")) as { category: string; n: number }[];
  return Object.fromEntries(rows.map((r) => [r.category, Number(r.n)]));
}

export async function listReports(opts: { category?: string; zone?: string; status?: Status; limit?: number } = {}) {
  let q = db().from("public_reports").select("*").is("duplicate_of_ref", null).order("created_at", { ascending: false }).limit(opts.limit ?? 500);
  if (opts.category) q = q.eq("category", opts.category);
  if (opts.zone) q = q.eq("zone_id", opts.zone);
  if (opts.status) q = q.eq("status", opts.status);
  return check(await q) as PublicReport[];
}

export async function getRecentlyResolved(limit = 6) {
  const rows = check(
    await db().from("public_reports").select("*").eq("status", "resolved").is("duplicate_of_ref", null)
      .order("resolved_at", { ascending: false }).limit(limit),
  ) as PublicReport[];
  const photos = await getPhotosFor(rows.map((r) => r.ref));
  return rows.map((r) => ({ ...r, photos: photos[r.ref] ?? [] }));
}

export async function getPhotosFor(refs: string[]): Promise<Record<string, Photo[]>> {
  if (!refs.length) return {};
  const rows = check(
    await db().from("report_photos").select("storage_key, kind, created_at, reports!inner(ref, hidden)")
      .in("reports.ref", refs).eq("hidden", false).eq("reports.hidden", false).order("created_at"),
  ) as unknown as { storage_key: string; kind: Photo["kind"]; reports: { ref: string } }[];
  const out: Record<string, Photo[]> = {};
  for (const p of rows) (out[p.reports.ref] ??= []).push({ key: p.storage_key, kind: p.kind });
  return out;
}

export async function getReport(ref: string) {
  const rows = check(await db().from("public_reports").select("*").eq("ref", ref).limit(1)) as PublicReport[];
  const r = rows[0];
  if (!r) return null;
  const photos = (await getPhotosFor([ref]))[ref] ?? [];
  let service: Service | null = null;
  if (r.service_id) {
    const s = check(await db().from("services").select("id, key, name_ar, name_da, name_fr").eq("id", r.service_id).limit(1)) as Service[];
    service = s[0] ?? null;
  }
  let externalBody: { name_ar: string; name_fr: string } | null = null;
  if (r.status === "out_of_scope" && r.external_body_id) {
    const e = check(await db().from("external_bodies").select("name_ar, name_fr").eq("id", r.external_body_id).limit(1)) as { name_ar: string; name_fr: string }[];
    externalBody = e[0] ?? null;
  }
  return { ...r, photos, service, externalBody };
}

export async function getBoundary(): Promise<GeoJSON.MultiPolygon | null> {
  return check(await db().rpc("boundary_geojson")) as GeoJSON.MultiPolygon | null;
}
