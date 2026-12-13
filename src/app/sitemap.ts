import type { MetadataRoute } from "next";
import { localePath, routing } from "@/i18n/routing";
import { getRooms } from "@/lib/rooms";
import { getPosts } from "@/content/blog";

export const revalidate = 86400;

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rooms = await getRooms(routing.defaultLocale);
  const paths = ["", "/rooms", "/riad", "/restaurant", "/gallery", "/story", "/activities", "/contact", "/book", "/privacy", "/blog", ...rooms.map((r) => `/rooms/${r.slug}`), ...getPosts("fr").map((p) => `/blog/${p.slug}`)];
  return paths.flatMap((p) =>
    routing.locales.map((locale) => ({
      url: `${base}${localePath(locale, p)}`,
      alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `${base}${localePath(l, p)}`])) },
    })),
  );
}
