import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({ locales: ["fr", "en", "es"], defaultLocale: "fr", localePrefix: "as-needed" });

/** Public path for a locale: the default locale (fr) has no prefix. */
export function localePath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path || "/" : `/${locale}${path}`;
}
