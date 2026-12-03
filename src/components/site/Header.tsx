"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { mediaUrl } from "@/lib/media";
import { LanguageLink } from "./LanguageLink";

/**
 * Navbar 2030: a floating glass pill that condenses on scroll, gold
 * underline choreography, a shine-swept Réserver button, and a full-screen
 * arch menu on phones.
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
    { href: "/contact", label: t("contact") },
  ] as const;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isHome = pathname === "/";
  // Over the hero the bar is bare text; the green glass arrives with the scroll.
  const glassy = scrolled || !isHome;

  return (
    <header className="db-navbar">
      <div className="wrap">
        <div className={`db-nav-pill ${glassy ? "is-scrolled" : "is-top"}`}>
          <Link href="/" aria-label={t("home")} className="db-nav-logo">
            <Image
              src={mediaUrl("brand/logo/svg/horizontal-gold.svg")}
              alt="Dar Banat"
              width={149}
              height={56}
              unoptimized
              priority
              className="h-9 w-auto md:h-10"
            />
          </Link>

          <nav className="db-nav-links" aria-label="Principal">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className={`db-nav-link ${isActive(link.href) ? "is-active" : ""}`}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="db-nav-actions">
            <LanguageLink label={t("language")} />
            <Link href="/book" className="db-nav-cta">
              <span>{t("book")}</span>
              <span className="db-nav-cta-arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <button
              type="button"
              className={`db-nav-burger ${open ? "is-open" : ""}`}
              aria-expanded={open}
              aria-label={open ? t("close") : t("menu")}
              onClick={() => setOpen((v) => !v)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </div>

      <div className={`db-nav-menu ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <nav className="db-nav-menu-links" aria-label="Menu">
          {[{ href: "/", label: t("home") }, ...links].map((link, i) => (
            <Link
              key={link.href}
              href={link.href}
              className="db-nav-menu-link"
              style={{ transitionDelay: open ? `${120 + i * 70}ms` : "0ms" }}
              tabIndex={open ? 0 : -1}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="db-nav-menu-foot">
          <LanguageLink label={t("language")} />
          <Link href="/book" className="db-nav-cta" tabIndex={open ? 0 : -1}>
            <span>{t("book")}</span>
            <span className="db-nav-cta-arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
