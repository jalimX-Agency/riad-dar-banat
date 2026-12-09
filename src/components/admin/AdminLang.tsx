"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const LANGS = [
  { key: "fr", label: "FR", site: "https://riaddarbanat.com" },
  { key: "en", label: "EN", site: "https://riaddarbanat.com/en" },
  { key: "es", label: "ES", site: "https://riaddarbanat.com/es" },
] as const;

export function AdminLang() {
  const pathname = usePathname();
  const params = useSearchParams();
  const current = params.get("lang") ?? "fr";
  return (
    <span className="db-adm-langs">
      {LANGS.map((l) => {
        const next = new URLSearchParams(params.toString());
        next.set("lang", l.key);
        return (
          <Link key={l.key} href={`${pathname}?${next.toString()}`} className={current === l.key ? "db-adm-lang is-active" : "db-adm-lang"} title={`Modifier en ${l.label}`}>
            {l.label}
          </Link>
        );
      })}
      <a href={LANGS.find((l) => l.key === current)?.site} target="_blank" rel="noreferrer" className="db-adm-lang db-adm-lang--site">
        Voir le site
      </a>
    </span>
  );
}
