import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Toutes les pages sont rendues à la demande (données en direct) : pas de cache incrémental.
export default defineCloudflareConfig({});
