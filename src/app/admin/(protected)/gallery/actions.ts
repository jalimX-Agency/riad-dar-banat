"use server";

import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { GALLERY_TAG } from "@/lib/gallery";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function addGalleryImage(form: FormData) {
  await requireUser();
  const key = str(form, "key");
  if (!key) redirect("/admin/gallery");
  const count = await db.galleryImage.count();
  await db.galleryImage.create({
    data: {
      key,
      order: count + 1,
      category: str(form, "category") || "house",
      altFr: str(form, "altFr"),
      altEn: str(form, "altEn"),
      altEs: str(form, "altEs"),
    },
  });
  revalidateTag(GALLERY_TAG);
  redirect("/admin/gallery");
}

export async function saveGalleryImage(form: FormData) {
  await requireUser();
  await db.galleryImage.update({
    where: { id: str(form, "id") },
    data: {
      order: Number(form.get("order")) || 0,
      category: str(form, "category") || "house",
      altFr: str(form, "altFr"),
      altEn: str(form, "altEn"),
      altEs: str(form, "altEs"),
    },
  });
  revalidateTag(GALLERY_TAG);
  redirect("/admin/gallery");
}

export async function deleteGalleryImage(form: FormData) {
  await requireUser();
  await db.galleryImage.delete({ where: { id: str(form, "id") } });
  revalidateTag(GALLERY_TAG);
  redirect("/admin/gallery");
}
