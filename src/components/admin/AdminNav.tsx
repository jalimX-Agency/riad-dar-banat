"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { BedDouble, CalendarDays, Images, Inbox, LayoutDashboard, LogOut, Settings, Ticket, Upload } from "lucide-react";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";

type Props = { pendingBookings: number; unreadMessages: number };

/** Grouped by job: the daily work first, the site's content after. */
export function AdminNav({ pendingBookings, unreadMessages }: Props) {
  const pathname = usePathname();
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
        { href: "/admin/import", label: "Import données", icon: Upload, badge: 0 },
      ],
    },
  ];
  return (
    <aside className="db-adm-side">
      <Link href="/admin" className="db-adm-logo" aria-label="Dar Banat, tableau de bord">
        <Image src={mediaUrl("brand/logo/svg/horizontal-gold.svg")} alt="Dar Banat" width={149} height={56} unoptimized priority className="db-adm-logo-img" />
        <span className="db-adm-logo-tag">Administration</span>
      </Link>
      <nav className="db-adm-nav" aria-label="Administration">
        {groups.map((g) => (
          <div key={g.title} className="db-adm-navgroup">
            <p className="db-adm-sub">{g.title}</p>
            {g.links.map((l) => {
              const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
              const Icon = l.icon;
              return (
                <Link key={l.href} href={l.href} className={cn("db-adm-link", active && "is-active")} aria-current={active ? "page" : undefined}>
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
      <button type="button" className="db-adm-out" onClick={() => signOut({ callbackUrl: "/admin/login" })}>
        <LogOut aria-hidden="true" /> Se déconnecter
      </button>
    </aside>
  );
}
