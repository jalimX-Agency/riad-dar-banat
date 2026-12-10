"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { BedDouble, CalendarDays, ExternalLink, Images, Inbox, LayoutDashboard, LogOut, Menu, Search, Settings, Ticket, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";

type Props = { pendingBookings: number; unreadMessages: number };

const LOGO = mediaUrl("brand/logo/svg/horizontal-gold.svg");

/** Grouped by job: the daily work first, the site's content after. On phones the sidebar becomes a drawer. */
export function AdminNav({ pendingBookings, unreadMessages }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const search = useRef<HTMLInputElement>(null);

  // Ctrl/⌘ + K: jump to the search from anywhere in the admin
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => search.current?.focus(), 0);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const groups = [
    {
      title: "Au quotidien",
      links: [
        { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, badge: 0 },
        { href: "/admin/calendar", label: "Calendrier", icon: CalendarDays, badge: 0 },
        { href: "/admin/bookings", label: "Réservations", icon: Ticket, badge: pendingBookings },
        { href: "/admin/messages", label: "Messages", icon: Inbox, badge: unreadMessages },
      ],
    },
    {
      title: "Le site",
      links: [
        { href: "/admin/rooms", label: "Chambres", icon: BedDouble, badge: 0 },
        { href: "/admin/gallery", label: "Galerie", icon: Images, badge: 0 },
        { href: "/admin/settings", label: "Réglages", icon: Settings, badge: 0 },
      ],
    },
  ];
  const totalBadges = pendingBookings + unreadMessages;

  return (
    <>
      <div className="db-adm-mobilebar">
        <Link href="/admin" aria-label="Dar Banat, tableau de bord">
          <Image src={LOGO} alt="Dar Banat" width={149} height={56} unoptimized className="db-adm-logo-img" />
        </Link>
        <button type="button" className="db-adm-burger" aria-label="Ouvrir le menu" aria-expanded={open} aria-controls="adm-side" onClick={() => setOpen(true)}>
          <Menu aria-hidden="true" />
          {totalBadges > 0 && (
            <em className="db-adm-burger-badge" aria-label={`${totalBadges} à traiter`}>
              {totalBadges}
            </em>
          )}
        </button>
      </div>
      {open && <button type="button" className="db-adm-backdrop" aria-label="Fermer le menu" onClick={close} />}
      <aside id="adm-side" className={cn("db-adm-side", open && "is-open")}>
        <button type="button" className="db-adm-close" aria-label="Fermer le menu" onClick={close}>
          <X aria-hidden="true" />
        </button>
        <Link href="/admin" onClick={close} className="db-adm-logo" aria-label="Dar Banat, tableau de bord">
          <Image src={LOGO} alt="Dar Banat" width={149} height={56} unoptimized priority className="db-adm-logo-img" />
          <span className="db-adm-logo-tag">Administration</span>
        </Link>
        <form action="/admin/bookings" role="search" className="adm-search" onSubmit={close}>
          <Search aria-hidden="true" />
          <input ref={search} name="q" type="search" placeholder="Rechercher…" title="Client, téléphone, e-mail ou référence" aria-label="Rechercher une réservation" autoComplete="off" />
          <kbd aria-hidden="true">Ctrl K</kbd>
        </form>
        <nav className="db-adm-nav" aria-label="Administration">
          {groups.map((g) => (
            <div key={g.title} className="db-adm-navgroup">
              <p className="db-adm-sub">{g.title}</p>
              {g.links.map((l) => {
                const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
                const Icon = l.icon;
                return (
                  <Link key={l.href} href={l.href} onClick={close} className={cn("db-adm-link", active && "is-active")} aria-current={active ? "page" : undefined}>
                    <Icon className="db-adm-ic" aria-hidden="true" />
                    <span>{l.label}</span>
                    {l.badge > 0 && (
                      <span className="db-adm-badge" aria-label={`${l.badge} à traiter`}>
                        {l.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="db-adm-sidefoot">
          <a href="https://riaddarbanat.com" target="_blank" rel="noreferrer" className="db-adm-out">
            <ExternalLink aria-hidden="true" /> Voir le site
          </a>
          <button type="button" className="db-adm-out" onClick={() => signOut({ callbackUrl: "/admin/login" })}>
            <LogOut aria-hidden="true" /> Se déconnecter
          </button>
        </div>
      </aside>
    </>
  );
}
