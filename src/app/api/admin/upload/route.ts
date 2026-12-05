import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireUser } from "@/lib/admin/guard";
import { putPublic, r2Configured } from "@/lib/storage/r2";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "image/svg+xml": "svg" };
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
const KEY_PATTERN = /^(rooms|gallery|hero|brand)\/[a-z0-9][a-z0-9/-]*\.(webp|jpg|png|mp4|svg)$/;

/**
 * Admin media upload. Stores in Cloudflare R2 when configured;
 * in local development (no R2 credentials) it writes under public/media
 * so the same keys resolve through mediaUrl(). An explicit validated
 * `key` may be supplied (used by the real-data import); otherwise a
 * random key is generated under `folder`.
 */
export async function POST(request: Request) {
  await requireUser();
  const form = await request.formData();
  const file = form.get("file");
  const folderRaw = String(form.get("folder") ?? "gallery");
  const folder = /^[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(folderRaw) ? folderRaw : "gallery";
  const keyRaw = String(form.get("key") ?? "");
  if (!(file instanceof File)) return NextResponse.json({ error: "file" }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: "type" }, { status: 400 });
  const maxBytes = file.type === "video/mp4" ? MAX_VIDEO_BYTES : MAX_BYTES;
  if (file.size > maxBytes) return NextResponse.json({ error: "size" }, { status: 400 });

  const key = KEY_PATTERN.test(keyRaw) && keyRaw.endsWith(`.${ext}`)
    ? keyRaw
    : `${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const body = new Uint8Array(await file.arrayBuffer());
  if (r2Configured()) {
    await putPublic(key, body, file.type);
  } else {
    const target = path.join(process.cwd(), "public", "media", key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body);
  }
  return NextResponse.json({ key });
}
