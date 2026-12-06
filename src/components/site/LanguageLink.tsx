"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export function LanguageLink({ label }: { label: string }) {
  const locale = useLocale();
  const other = locale === "fr" ? "en" : "fr";
  return (
    <Link href={usePathname()} locale={other} lang={other} className="db-lang-link">
      <span className="db-lang-full">{label}</span>
      <span className="db-lang-compact" aria-hidden="true">
        <span className={locale === "fr" ? "is-current" : ""}>FR</span>
        <span className="db-lang-sep">/</span>
        <span className={locale === "en" ? "is-current" : ""}>EN</span>
      </span>
    </Link>
  );
}
