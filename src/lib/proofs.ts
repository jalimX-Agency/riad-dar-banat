import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { proofKey } from "@/lib/booking-access";
import { deletePublic, getPrivate, headPrivate, putPrivate, r2Configured } from "@/lib/storage/r2";

/**
 * The deposit proof a guest sends for a booking: one file per booking (a new one replaces it).
 * Stored in R2 under an unguessable key; the database keeps nothing.
 * In local development without R2 keys it goes to .local-proofs/ (git-ignored), never in production.
 */
export type ProofInfo = { name: string; type: string; size: number; uploadedAt: string };

const localDir = () => path.join(process.cwd(), ".local-proofs");
const localStore = () => !r2Configured() && process.env.NODE_ENV !== "production";

export async function saveProof(bookingId: string, body: Uint8Array, type: string, name: string) {
  const info: ProofInfo = { name: name.slice(0, 120), type, size: body.byteLength, uploadedAt: new Date().toISOString() };
  const meta = { name: encodeURIComponent(info.name), size: String(info.size), uploadedat: info.uploadedAt };
  const key = proofKey(bookingId);
  if (localStore()) {
    const file = path.join(localDir(), key.replace(/\//g, "_"));
    await mkdir(localDir(), { recursive: true });
    await writeFile(file, body);
    await writeFile(`${file}.json`, JSON.stringify(info));
    return info;
  }
  if (!r2Configured()) throw new Error("storage-not-configured");
  await putPrivate(key, body, type, meta);
  return info;
}

const fromMeta = (meta: Record<string, string>, type: string): ProofInfo => ({
  name: decodeURIComponent(meta.name ?? "preuve"),
  type,
  size: Number(meta.size ?? 0),
  uploadedAt: meta.uploadedat ?? "",
});

export async function proofInfo(bookingId: string): Promise<ProofInfo | null> {
  const key = proofKey(bookingId);
  if (localStore()) {
    try {
      return JSON.parse(await readFile(path.join(localDir(), `${key.replace(/\//g, "_")}.json`), "utf8")) as ProofInfo;
    } catch {
      return null;
    }
  }
  const meta = await headPrivate(key);
  return meta ? fromMeta(meta, "") : null;
}

export async function readProof(bookingId: string): Promise<{ body: Uint8Array; info: ProofInfo } | null> {
  const key = proofKey(bookingId);
  if (localStore()) {
    try {
      const file = path.join(localDir(), key.replace(/\//g, "_"));
      const info = JSON.parse(await readFile(`${file}.json`, "utf8")) as ProofInfo;
      return { body: new Uint8Array(await readFile(file)), info };
    } catch {
      return null;
    }
  }
  const obj = await getPrivate(key);
  return obj ? { body: obj.body, info: fromMeta(obj.meta, obj.contentType) } : null;
}

/** Remove the proof with its booking: it is personal data. Never throws. */
export async function deleteProof(bookingId: string) {
  const key = proofKey(bookingId);
  try {
    if (localStore()) {
      const file = path.join(localDir(), key.replace(/\//g, "_"));
      await rm(file, { force: true });
      await rm(`${file}.json`, { force: true });
    } else if (r2Configured()) {
      await deletePublic(key);
    }
  } catch {
    // A file left behind is unreachable without the booking; the delete still goes through.
  }
}

/** Read the real type from the first bytes: never trust the browser's label. */
export function sniffType(b: Uint8Array): string | null {
  const s = (i: number, n: number) => String.fromCharCode(...b.slice(i, i + n));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && s(1, 3) === "PNG") return "image/png";
  if (s(0, 4) === "RIFF" && s(8, 4) === "WEBP") return "image/webp";
  if (s(0, 5) === "%PDF-") return "application/pdf";
  if (s(4, 4) === "ftyp" && /^(heic|heix|mif1|msf1|hevc)/.test(s(8, 4))) return "image/heic";
  return null;
}
