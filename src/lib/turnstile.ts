import "server-only";

/** Vérifie un jeton Cloudflare Turnstile. Sans clé secrète configurée (dev), la vérification est ignorée. */
export async function verifyTurnstile(token: string | null, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return process.env.NODE_ENV !== "production";
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const j = (await r.json()) as { success?: boolean };
  return !!j.success;
}

export async function turnstileSiteKey(): Promise<string> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    if (env.TURNSTILE_SITE_KEY) return env.TURNSTILE_SITE_KEY;
  } catch {}
  return process.env.TURNSTILE_SITE_KEY ?? "1x00000000000000000000AA"; // clé de test Cloudflare
}
