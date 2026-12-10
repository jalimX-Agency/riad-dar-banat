import { ExternalLink, Search } from "lucide-react";
import { AdminNav } from "@/components/admin/AdminNav";
import { KeepSession } from "@/components/admin/KeepSession";
import { Toaster } from "@/components/admin/Toaster";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [pendingBookings, unreadMessages] = await Promise.all([
    db.booking.count({ where: { status: "REQUESTED" } }).catch(() => 0),
    db.message.count({ where: { readAt: null } }).catch(() => 0),
  ]);
  const label = user.name || user.email || "Admin";
  return (
    <div className="db-admin">
      <a href="#adm-main" className="db-adm-skip">
        Aller au contenu
      </a>
      <KeepSession />
      <Toaster />
      <AdminNav pendingBookings={pendingBookings} unreadMessages={unreadMessages} />
      <div className="db-adm-wrap">
        <div className="db-adm-topbar">
          <form action="/admin/bookings" className="db-adm-search" role="search">
            <Search aria-hidden="true" />
            <input name="q" type="search" placeholder="Rechercher un client, une référence, un téléphone" aria-label="Rechercher une réservation" />
          </form>
          <a href="https://riaddarbanat.com" target="_blank" rel="noreferrer" className="adm-btn db-adm-site">
            Voir le site <ExternalLink aria-hidden="true" />
          </a>
          <div className="db-adm-user" title={label}>
            <span className="db-adm-av" aria-hidden="true">
              {label.slice(0, 1).toUpperCase()}
            </span>
            <span>{label}</span>
          </div>
        </div>
        <main id="adm-main" className="db-adm-main">
          {children}
        </main>
      </div>
    </div>
  );
}
