declare global {
  interface CloudflareEnv {
    PHOTOS: R2Bucket;
    TURNSTILE_SITE_KEY?: string;
  }
}
export {};
