"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";

type Props = { pendingBookings: number; unreadMessages: number };

const ICONS: Record<string, React.ReactNode> = {
  "/admin": (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></svg>),
  "/admin/calendar": (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /><circle cx="8.5" cy="14.5" r="1.1" fill="currentColor" stroke="none" /><circle cx="12" cy="14.5" r="1.1" fill="currentColor" stroke="none" /><circle cx="15.5" cy="14.5" r="1.1" fill="currentColor" stroke="none" /></svg>),
  "/admin/bookings": (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2.5 2.5 0 0 0 0 5v1a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1a2.5 2.5 0 0 0 0-5V8Z" /><path d="M13 6v2M13 11v2M13 16v2" strokeDasharray="1 3" /></svg>),
  "/admin/messages": (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>),
  "/admin/rooms": (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6" /><path d="M3 18h18M5 10V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" /><circle cx="8" cy="13" r="1.4" /></svg>),
  "/admin/gallery": (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="m4 18 5-5 3 3 4-4 4 4" /></svg>),
  "/admin/settings": (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></svg>),
  "/admin/import": (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 16V4m0 0 4 4m-4-4L8 8" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>),
};

export function AdminNav({ pendingBookings, unreadMessages }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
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
  const totalBadges = pendingBookings + unreadMessages;
  return (
    <>
      <div className="db-adm-mobilebar">
        <div className="db-adm-logo">Dar <span>Banat</span></div>
        <button type="button" className="db-adm-burger" aria-label="Menu" onClick={() => setOpen(true)}>
          <span /><span /><span />
          {totalBadges > 0 && <em className="db-adm-burger-badge">{totalBadges}</em>}
        </button>
      </div>
      {open && <button type="button" className="db-adm-backdrop" aria-label="Fermer" onClick={() => setOpen(false)} />}
      <aside className={open ? "db-adm-side is-open" : "db-adm-side"}>
        <button type="button" className="db-adm-close" aria-label="Fermer le menu" onClick={() => setOpen(false)}>✕</button>
      <div className="db-adm-logo">
        Dar <span>Banat</span>
      </div>
      <p className="db-adm-sub">Administration</p>
      <nav className="db-adm-nav">
        {links.map((l) => {
          const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={active ? "db-adm-link is-active" : "db-adm-link"}>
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
        <Link href="/admin/bookings?status=REQUESTED" onClick={() => setOpen(false)}>Voir les demandes</Link>
      </div>
      <button type="button" className="db-adm-out" onClick={() => signOut({ callbackUrl: "/admin/login" })}>
        Se déconnecter
      </button>
      </aside>
    </>
  );
}
