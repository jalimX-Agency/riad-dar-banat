"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const links = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/rooms", label: "Chambres" },
  { href: "/admin/gallery", label: "Galerie" },
  { href: "/admin/bookings", label: "Réservations" },
  { href: "/admin/calendar", label: "Calendrier" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/settings", label: "Réglages du site" },
  { href: "/admin/import", label: "Import données réelles" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
      {links.map((l) => {
        const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={active ? "db-btn db-btn--main" : "db-btn db-btn--line"}>
            {l.label}
          </Link>
        );
      })}
      <button type="button" className="db-btn db-btn--text ml-auto" onClick={() => signOut({ callbackUrl: "/admin/login" })}>
        Se déconnecter
      </button>
    </nav>
  );
}
