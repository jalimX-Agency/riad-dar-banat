"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

type Props = { pendingBookings: number; unreadMessages: number };

const ICONS: Record<string, string> = {
  "/admin": "▦",
  "/admin/calendar": "▤",
  "/admin/bookings": "▥",
  "/admin/messages": "✉",
  "/admin/rooms": "⌂",
  "/admin/gallery": "▧",
  "/admin/settings": "⚙",
  "/admin/import": "⇪",
};

export function AdminNav({ pendingBookings, unreadMessages }: Props) {
  const pathname = usePathname();
  const links = [
    { href: "/admin", label: "Tableau de bord", badge: 0 },
    { href: "/admin/calendar", label: "Calendrier", badge: 0 },
    { href: "/admin/bookings", label: "Réservations", badge: pendingBookings },
    { href: "/admin/messages", label: "Messages", badge: unreadMessages },
    { href: "/admin/rooms", label: "Chambres", badge: 0 },
    { href: "/admin/gallery", label: "Galerie", badge: 0 },
    { href: "/admin/settings", label: "Réglages du site", badge: 0 },
    { href: "/admin/import", label: "Import données", badge: 0 },
  ];
  return (
    <aside className="db-adm-side">
      <div className="db-adm-logo">
        Dar <span>Banat</span>
      </div>
      <p className="db-adm-sub">Administration</p>
      <nav className="db-adm-nav">
        {links.map((l) => {
          const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} className={active ? "db-adm-link is-active" : "db-adm-link"}>
              <span className="db-adm-ic">{ICONS[l.href]}</span>
              {l.label}
              {l.badge > 0 && <span className="db-adm-badge">{l.badge}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="db-adm-promo">
        <strong>{pendingBookings} demande{pendingBookings > 1 ? "s" : ""} en attente</strong>
        <p>Confirmez-les pour bloquer les dates aux visiteurs.</p>
        <Link href="/admin/bookings?status=REQUESTED">Voir les demandes</Link>
      </div>
      <button type="button" className="db-adm-out" onClick={() => signOut({ callbackUrl: "/admin/login" })}>
        Se déconnecter
      </button>
    </aside>
  );
}
