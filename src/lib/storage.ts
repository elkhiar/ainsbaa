import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

async function bucket(): Promise<R2Bucket> {
  const { env } = await getCloudflareContext({ async: true });
  if (!env.PHOTOS) throw new Error("binding R2 PHOTOS manquant");
  return env.PHOTOS;
}

export async function putPhoto(key: string, data: ArrayBuffer) {
  await (await bucket()).put(key, data, { httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" } });
}

export async function getPhoto(key: string) {
  return (await bucket()).get(key);
}

/** JPEG uniquement : le navigateur ré-encode chaque photo, ce qui supprime les métadonnées EXIF (dont le GPS). */
export function isJpeg(buf: ArrayBuffer): boolean {
  const b = new Uint8Array(buf.slice(0, 3));
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
}

/** Retire tout segment APP1 (EXIF/XMP) restant, par sécurité. */
export function stripJpegMetadata(buf: ArrayBuffer): ArrayBuffer {
  const src = new Uint8Array(buf);
  const out: number[] = [0xff, 0xd8];
  let i = 2;
  while (i + 4 <= src.length && src[i] === 0xff) {
    const marker = src[i + 1];
    if (marker === 0xda) break; // début des données d'image
    const len = (src[i + 2] << 8) | src[i + 3];
    const isMeta = marker === 0xe1 || marker === 0xed; // APP1 (EXIF/XMP), APP13 (IPTC)
    if (!isMeta) for (let k = i; k < i + 2 + len; k++) out.push(src[k]);
    i += 2 + len;
  }
  const head = Uint8Array.from(out);
  const rest = src.subarray(i);
  const res = new Uint8Array(head.length + rest.length);
  res.set(head);
  res.set(rest, head.length);
  return res.buffer;
}
