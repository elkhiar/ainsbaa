import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Les photos sont servies par notre propre route (/photos/...), pas d'optimisation d'images externe.
  images: { unoptimized: true },
};

export default nextConfig;

// Donne accès aux bindings Cloudflare (R2…) pendant `next dev`.
initOpenNextCloudflareForDev();
