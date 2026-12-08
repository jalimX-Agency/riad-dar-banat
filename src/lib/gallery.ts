import { cache } from "react";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";

/** Every admin save that changes the gallery must call revalidateTag(GALLERY_TAG). */
export const GALLERY_TAG = "gallery";

const loadGallery = unstable_cache(
  async () =>
    db.galleryImage.findMany({
      orderBy: { order: "asc" },
      select: { id: true, key: true, category: true, altFr: true, altEn: true, altEs: true },
    }),
  ["site-gallery"],
  { tags: [GALLERY_TAG], revalidate: 86_400 },
);

export const getGallery = cache(async (locale: string) => {
  if (!process.env.DATABASE_URL) return [];
  return (await loadGallery()).map((g) => ({
    id: g.id,
    key: g.key,
    category: g.category,
    src: mediaUrl(g.key),
    alt: locale === "en" ? g.altEn || g.altFr : locale === "es" ? g.altEs || g.altEn || g.altFr : g.altFr || g.altEn,
  }));
});
