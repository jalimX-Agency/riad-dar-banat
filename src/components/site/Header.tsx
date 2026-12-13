"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { mediaUrl } from "@/lib/media";
import { LanguageMenu } from "./LanguageMenu";

function RosetteDivider() {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <div className="db-divider" aria-hidden="true">
      <svg viewBox="0 0 40 40">
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          {petals.map((deg) => (
            <ellipse key={deg} cx="20" cy="11" rx="4.4" ry="8" transform={`rotate(${deg} 20 20)`} />
          ))}
          <circle cx="20" cy="20" r="3" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Full-width navbar on the design system: bare over the hero (plaster text,
 * gold logo), then a solid plaster bar with ink text and the green logo
 * once the page scrolls. Other pages start solid.
 */
export function Header() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open ]);

  const links = [
    { href: "/rooms", label: t("rooms") },
    { href: "/riad", label: t("riad") },
    { href: "/story", label: t("story") },
    { href: "/activities", label: t("activities") },
    { href: "/restaurant", label: t("restaurant") },
    { href: "/gallery", label: t("gallery") },
    { href: "/contact", label: t("contact") },
  ] as const;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const solid = scrolled || pathname !== "/";

  return (
    <header className="db-navbar">
      <div className={`db-nav-bar ${solid ? "is-solid" : "is-top"}`}>
        <div className="wrap db-nav-inner">
          <Link href="/" aria-label={t("home")} className="db-nav-logo">
            <Image
              src={mediaUrl("brand/logo/svg/horizontal-gold.svg")}
              alt="Dar Banat"
              width={149}
              height={56}
              unoptimized
              priority
              className="logo-gold h-10 w-auto"
            />
            <Image
              src={mediaUrl("brand/logo/svg/horizontal-green.svg")}
              alt=""
              aria-hidden="true"
              width={149}
              height={56}
              unoptimized
              className="logo-green h-10 w-auto"
            />
            <Image
              src={mediaUrl("brand/logo/svg/emblem-gold.svg")}
              alt=""
              aria-hidden="true"
              width={56}
              height={56}
              unoptimized
              className="logo-emblem"
            />
          </Link>

          <nav className="db-nav-links" aria-label={t("mainLabel")}>
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="db-nav-link"
                aria-current={isActive(link.href) ? "page" : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="db-nav-actions">
            <LanguageMenu />
            <Link href="/rooms" className="db-btn db-btn--main">
              {t("book")}
            </Link>
            <button
              type="button"
              className={`db-nav-burger ${open ? "is-open" : ""}`}
              aria-expanded={open}
              aria-label={open ? t("close") : t("menu")}
              onClick={() => setOpen((v) => !v)}
            >
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className={`db-nav-menu ${open ? "is-open" : ""}`} data-theme="dark" aria-hidden={!open}>
        <nav className="db-nav-menu-links" aria-label={t("menu")}>
          {[{ href: "/", label: t("home") }, ...links].map((link, i) => (
            <Link
              key={link.href}
              href={link.href}
              className="db-nav-menu-link"
              style={{ transitionDelay: open ? `${80 + i * 60}ms` : "0ms" }}
              tabIndex={open ? 0 : -1}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="db-nav-menu-foot">
          <RosetteDivider />
          <div className="db-nav-menu-actions">
            <LanguageMenu />
            <Link href="/rooms" className="db-btn db-btn--main" tabIndex={open ? 0 : -1}>
              {t("book")}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
