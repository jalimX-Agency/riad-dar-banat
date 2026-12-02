"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export function LanguageLink({ label }: { label: string }) {
  const other = useLocale() === "fr" ? "en" : "fr";
  return (
    <Link href={usePathname()} locale={other} lang={other} className="py-3 hover:text-accent-text">
      {label}
    </Link>
  );
}
