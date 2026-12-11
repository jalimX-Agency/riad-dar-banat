import { cache } from "react";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";

/** Every admin save that changes a room must call revalidateTag(ROOMS_TAG). */
export const ROOMS_TAG = "rooms";

/** Cached across requests, so public pages do not wake the database. Decimal becomes number: cache values are JSON. */
const loadRooms = unstable_cache(
  async () =>
    (
      await db.room.findMany({
        where: { active: true },
        orderBy: { order: "asc" },
        select: {
          id: true,
          slug: true,
          basePrice: true,
          extraGuestPrice: true,
          currency: true,
          maxAdults: true,
          floor: true,
          sizeM2: true,
          breakfastIncluded: true,
          amenities: true,
          coverImage: true,
          images: true,
          translations: { select: { locale: true, name: true, tagline: true, description: true, view: true, beds: true } },
        },
      })
    ).map((r) => ({
      ...r,
      basePrice: Number(r.basePrice),
      extraGuestPrice: r.extraGuestPrice === null ? null : Number(r.extraGuestPrice),
    })),
  ["site-rooms-v2"],
  { tags: [ROOMS_TAG], revalidate: 86_400 },
);

/** Active rooms in the owner's order. Empty until a database is connected, so the project builds without one. */
export const getRooms = cache(async (locale: string) => {
  if (!process.env.DATABASE_URL) return [];
  return (await loadRooms()).map(({ translations, coverImage, images, ...room }) => {
    const t = translations.find((x) => x.locale === locale) ?? translations[0];
    return {
      ...room,
      name: t?.name ?? room.slug,
      tagline: t?.tagline ?? "",
      description: t?.description ?? "",
      view: t?.view ?? "",
      beds: t?.beds ?? "",
      cover: mediaUrl(coverImage ?? images[0]),
      images: images.map(mediaUrl),
    };
  });
});

export type RoomView = Awaited<ReturnType<typeof getRooms>>[number];

export const getRoom = cache(async (locale: string, slug: string) => (await getRooms(locale)).find((r) => r.slug === slug) ?? null);
