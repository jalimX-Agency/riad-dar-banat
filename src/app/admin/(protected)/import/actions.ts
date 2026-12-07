"use server";

import { revalidateTag } from "next/cache";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { GALLERY_TAG } from "@/lib/gallery";
import { REAL_GALLERY, REAL_ROOMS, REAL_SETTINGS } from "@/lib/real-data";
import { ROOMS_TAG } from "@/lib/rooms";
import { SETTINGS_TAG } from "@/lib/settings";

/**
 * One-time load of the real riad content (owner's report + photo set) into
 * the database. Photo files themselves are uploaded to R2 by the import
 * page before this runs; here we only create/update the records that point
 * at those R2 keys. Idempotent: rooms upsert by slug, gallery rows are
 * replaced, settings upsert. Demo rooms are deactivated (kept for history
 * if they ever received a booking).
 */
export async function importRealData(): Promise<{ rooms: number; gallery: number }> {
  await requireUser();

  await db.siteSettings.upsert({ where: { id: 1 }, update: REAL_SETTINGS, create: { id: 1, ...REAL_SETTINGS } });

  const realSlugs = REAL_ROOMS.map((r) => r.slug);
  await db.room.updateMany({ where: { slug: { notIn: realSlugs } }, data: { active: false } });

  for (const room of REAL_ROOMS) {
    const data = {
      order: room.order,
      active: true,
      basePrice: room.basePrice,
      extraGuestPrice: room.extraGuestPrice,
      currency: "EUR",
      maxAdults: room.maxAdults,
      floor: -1,
      sizeM2: room.sizeM2,
      breakfastIncluded: true,
      amenities: room.amenities,
      coverImage: room.photoKeys[0] ?? null,
      images: room.photoKeys,
    };
    const saved = await db.room.upsert({
      where: { slug: room.slug },
      update: data,
      create: { slug: room.slug, ...data },
    });
    for (const locale of ["fr", "en", "es"] as const) {
      const t = room[locale];
      await db.roomTranslation.upsert({
        where: { roomId_locale: { roomId: saved.id, locale } },
        update: { ...t, view: "" },
        create: { roomId: saved.id, locale, ...t, view: "" },
      });
    }
  }

  await db.galleryImage.deleteMany({});
  await db.galleryImage.createMany({
    data: REAL_GALLERY.map((g, i) => ({ key: g.key, category: g.category, altFr: g.altFr, altEn: g.altEn, altEs: g.altEs, order: i + 1 })),
  });

  revalidateTag(ROOMS_TAG);
  revalidateTag(GALLERY_TAG);
  revalidateTag(SETTINGS_TAG);
  return { rooms: REAL_ROOMS.length, gallery: REAL_GALLERY.length };
}
