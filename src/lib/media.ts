/**
 * Files are stored by key (for example "rooms/<slug>/01.webp"). Production serves them from Cloudflare R2.
 * Without NEXT_PUBLIC_R2_URL they come from public/media (see scripts/local-media.mjs).
 */
const R2 = process.env.NEXT_PUBLIC_R2_URL?.replace(/\/$/, "");

export function mediaUrl(key: string | null | undefined): string {
  if (!key) return "";
  if (/^https?:\/\//.test(key)) return key;
  return R2 ? `${R2}/${key}` : `/media/${key}`;
}
