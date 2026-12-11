import "server-only";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/** Cloudflare R2 for every file the site stores. Nothing heavy goes into the database. Server only. */
const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env;

let client: S3Client | null = null;
function s3() {
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID ?? "", secretAccessKey: R2_SECRET_ACCESS_KEY ?? "" },
  });
  return client;
}

export const r2Configured = () => Boolean(R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME);

export async function putPublic(key: string, body: Uint8Array, contentType: string) {
  await s3().send(new PutObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key, Body: body, ContentType: contentType, CacheControl: "public, max-age=31536000, immutable" }));
}

export async function deletePublic(key: string) {
  await s3().send(new DeleteObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
}

/* ---- Private files (payment proofs). Never sent with a public cache header, read back only through an authenticated route. ---- */

export async function putPrivate(key: string, body: Uint8Array, contentType: string, meta: Record<string, string>) {
  await s3().send(new PutObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key, Body: body, ContentType: contentType, CacheControl: "private, no-store", Metadata: meta }));
}

export async function getPrivate(key: string): Promise<{ body: Uint8Array; contentType: string; meta: Record<string, string> } | null> {
  try {
    const res = await s3().send(new GetObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
    const body = await res.Body?.transformToByteArray();
    if (!body) return null;
    return { body, contentType: res.ContentType ?? "application/octet-stream", meta: res.Metadata ?? {} };
  } catch {
    return null;
  }
}

export async function headPrivate(key: string): Promise<Record<string, string> | null> {
  try {
    const res = await s3().send(new HeadObjectCommand({ Bucket: R2_BUCKET_NAME, Key: key }));
    return res.Metadata ?? {};
  } catch {
    return null;
  }
}
