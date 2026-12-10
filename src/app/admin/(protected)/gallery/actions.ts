"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { GALLERY_TAG } from "@/lib/gallery";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const clean = (s: string) => s.trim().replace(/[^a-z0-9-]/g, "").slice(0, 40) || "patio";

function refresh() {
  revalidateTag(GALLERY_TAG);
  revalidatePath("/admin/gallery");
}

/** Adds freshly uploaded photos at the end of their category. */
export async function addGalleryImages(keys: string[], category: string) {
  await requireUser();
  const list = keys.map((k) => k.trim()).filter((k) => /^gallery\/[\w.\-/]+$/.test(k));
  if (!list.length) return;
  const last = await db.galleryImage.aggregate({ _max: { order: true } });
  const start = (last._max.order ?? 0) + 1;
  await db.galleryImage.createMany({ data: list.map((key, i) => ({ key, order: start + i, category: clean(category) })) });
  refresh();
}

export async function saveGalleryImage(form: FormData) {
  await requireUser();
  await db.galleryImage.update({
    where: { id: str(form, "id") },
    data: {
      category: clean(str(form, "category")),
      altFr: str(form, "altFr").slice(0, 200),
      altEn: str(form, "altEn").slice(0, 200),
      altEs: str(form, "altEs").slice(0, 200),
    },
  });
  refresh();
}

export async function deleteGalleryImage(form: FormData) {
  await requireUser();
  await db.galleryImage.delete({ where: { id: str(form, "id") } });
  refresh();
}

/**
 * Moves a photo one place earlier or later inside its category (the site
 * shows each category on its own). The category keeps its order values, so
 * photos of other categories do not move.
 */
export async function moveGalleryImage(id: string, dir: -1 | 1) {
  await requireUser();
  const photo = await db.galleryImage.findUnique({ where: { id }, select: { category: true } });
  if (!photo) return;
  const list = await db.galleryImage.findMany({ where: { category: photo.category }, orderBy: [{ order: "asc" }, { createdAt: "asc" }], select: { id: true, order: true } });
  const i = list.findIndex((g) => g.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  const values = list.map((g) => g.order);
  for (let k = 1; k < values.length; k++) if (values[k] <= values[k - 1]) values[k] = values[k - 1] + 1;
  [list[i], list[j]] = [list[j], list[i]];
  await db.$transaction(list.map((g, k) => db.galleryImage.update({ where: { id: g.id }, data: { order: values[k] } })));
  refresh();
}
