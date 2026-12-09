import type { Metadata } from "next";
import { localePath, routing } from "@/i18n/routing";
import { mediaUrl } from "./media";

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

type Args = {
  locale: string;
  /** path without locale, e.g. "" for home, "/rooms", "/rooms/banat" */
  path: string;
  title: string;
  description: string;
  /** media key for the social image */
  imageKey?: string;
};

export function pageMetadata({ locale, path, title, description, imageKey = "hero/poster.webp" }: Args): Metadata {
  const languages = Object.fromEntries(routing.locales.map((l) => [l, `${base}${localePath(l, path)}`]));
  const media = mediaUrl(imageKey);
  const image = media.startsWith("http") ? media : `${base}${media}`;
  return {
    title,
    description,
    alternates: {
      canonical: `${base}${localePath(locale, path)}`,
      languages: { ...languages, "x-default": `${base}${localePath(routing.defaultLocale, path)}` },
    },
    openGraph: {
      type: "website",
      siteName: "Riad Dar Banat",
      locale: locale === "fr" ? "fr_FR" : locale === "es" ? "es_ES" : "en_GB",
      title,
      description,
      url: `${base}${localePath(locale, path)}`,
      images: [{ url: image }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
