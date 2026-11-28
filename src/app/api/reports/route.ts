import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/turnstile";
import { isJpeg, putPhoto, stripJpegMetadata } from "@/lib/storage";
import { CATEGORIES, normalizePhone } from "@/lib/domain";

const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

/** Création d'un signalement (multipart/form-data). La référence est générée par la base. */
export async function POST(req: NextRequest) {
  let form: FormData;
  try { form = await req.formData(); } catch { return bad("bad_request"); }
  const s = (k: string) => String(form.get(k) ?? "").trim();

  const ip = req.headers.get("cf-connecting-ip");
  if (!(await verifyTurnstile(s("token") || null, ip))) return bad("captcha", 403);

  const category = s("category");
  const title = s("title"), description = s("description"), landmark = s("landmark"), name = s("name");
  const lat = Number(s("lat")), lng = Number(s("lng"));
  const phone = normalizePhone(s("phone"));
  if (!(CATEGORIES as readonly string[]).includes(category)) return bad("category");
  if (title.length < 3 || title.length > 120) return bad("title");
  if (landmark.length < 2 || landmark.length > 200) return bad("landmark");
  if (description.length > 2000 || name.length > 120) return bad("too_long");
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return bad("location");
  if (!phone) return bad("phone");
  if (s("consent") !== "true") return bad("consent");

  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0).slice(0, MAX_PHOTOS);
  const photos: ArrayBuffer[] = [];
  for (const f of files) {
    if (f.size > MAX_PHOTO_BYTES) return bad("photo");
    const buf = await f.arrayBuffer();
    if (!isJpeg(buf)) return bad("photo");
    photos.push(stripJpegMetadata(buf));
  }

  const { data, error } = await db().rpc("create_report", {
    p_category: category, p_title: title, p_description: description, p_landmark: landmark,
    p_lat: lat, p_lng: lng, p_name: name, p_phone: phone, p_consent: true,
  });
  if (error) return bad(error.message.includes("outside_boundary") ? "outside" : "error", error.message.includes("outside_boundary") ? 422 : 500);
  const row = (data as { id: string; ref: string }[])[0];

  for (const buf of photos) {
    const key = `${row.ref.toLowerCase()}/${crypto.randomUUID()}.jpg`;
    try {
      await putPhoto(key, buf);
      await db().from("report_photos").insert({ report_id: row.id, storage_key: key, kind: "initial" });
    } catch (e) {
      console.error("photo upload failed", e); // le signalement reste valide sans la photo
    }
  }
  return NextResponse.json({ ref: row.ref }, { status: 201 });
}
