/**
 * Local verification helper: runs the same writes as the admin
 * "Import données réelles" action against the local database.
 * Production uses the admin page (photos go to R2 there).
 * Run: npx tsx scripts/import-real-local.ts
 */
import { PrismaClient } from "@prisma/client";
import { REAL_GALLERY, REAL_ROOMS, REAL_SETTINGS } from "../src/lib/real-data";

const db = new PrismaClient();

async function main() {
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
    const saved = await db.room.upsert({ where: { slug: room.slug }, update: data, create: { slug: room.slug, ...data } });
    for (const locale of ["fr", "en", "es"] as const) {
      const t = room[locale];
      await db.roomTranslation.upsert({
        where: { roomId_locale: { roomId: saved.id, locale } },
        update: { ...t, view: "" },
        create: { roomId: saved.id, locale, ...t, view: "" },
      });
    }
    console.log(`room ${room.slug} ok (${room.photoKeys.length} photos)`);
  }
  await db.galleryImage.deleteMany({});
  await db.galleryImage.createMany({
    data: REAL_GALLERY.map((g, i) => ({ key: g.key, category: g.category, altFr: g.altFr, altEn: g.altEn, altEs: g.altEs, order: i + 1 })),
  });
  console.log(`gallery ${REAL_GALLERY.length} ok`);
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
