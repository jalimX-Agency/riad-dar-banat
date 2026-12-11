import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The guest's private link to their booking: /reservation/<id>/<token>.
 * The token is an HMAC of the booking id with the server secret, so nothing new is stored
 * and the link cannot be guessed from the id (which is never shown whole to anyone else).
 */
function secret() {
  const s = process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("NEXTAUTH_SECRET is not set");
  return s;
}

export function bookingToken(id: string): string {
  return createHmac("sha256", secret()).update(`booking:${id}`).digest("base64url").slice(0, 32);
}

export function verifyBookingToken(id: string, token: string): boolean {
  if (!/^[a-z0-9]{10,40}$/.test(id) || typeof token !== "string" || token.length !== 32) return false;
  const a = Buffer.from(bookingToken(id));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Path for next-intl links (no locale prefix) and the absolute URL for e-mails. */
export function bookingPath(id: string) {
  return `/reservation/${id}/${bookingToken(id)}`;
}

export function bookingUrl(id: string, locale: string) {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const prefix = locale === "fr" ? "" : `/${locale}`;
  return `${site}${prefix}${bookingPath(id)}`;
}

/** Object key of the payment proof: unguessable even if the bucket were listed or public. */
export function proofKey(id: string) {
  return `private/proofs/${createHmac("sha256", secret()).update(`proof:${id}`).digest("hex").slice(0, 40)}`;
}
