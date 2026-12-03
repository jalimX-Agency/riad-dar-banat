import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireUser } from "@/lib/admin/guard";
import { putPublic, r2Configured } from "@/lib/storage/r2";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 8 * 1024 * 1024;

/**
 * Admin photo upload. Stores in Cloudflare R2 when configured;
 * in local development (no R2 credentials) it writes under public/media
 * so the same keys resolve through mediaUrl().
 */
export async function POST(request: Request) {
  await requireUser();
  const form = await request.formData();
  const file = form.get("file");
  const folderRaw = String(form.get("folder") ?? "gallery");
  const folder = /^[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(folderRaw) ? folderRaw : "gallery";
  if (!(file instanceof File)) return NextResponse.json({ error: "file" }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: "type" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "size" }, { status: 400 });

  const key = `${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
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
