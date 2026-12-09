import { AdminNav } from "@/components/admin/AdminNav";
import { AdminLang } from "@/components/admin/AdminLang";
import { Suspense } from "react";
import { KeepSession } from "@/components/admin/KeepSession";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const [pendingBookings, unreadMessages] = await Promise.all([
    db.booking.count({ where: { status: "REQUESTED" } }).catch(() => 0),
    db.message.count({ where: { readAt: null } }).catch(() => 0),
  ]);
  return (
    <div className="db-admin">
      <KeepSession />
      <AdminNav pendingBookings={pendingBookings} unreadMessages={unreadMessages} />
      <div className="db-adm-wrap">
        <div className="db-adm-topbar">
          <form action="/admin/bookings" className="db-adm-search">
            <input name="q" placeholder="Rechercher un client, une référence, un téléphone…" />
          </form>
          <Suspense>
            <AdminLang />
          </Suspense>
          <div className="db-adm-user">
            <span className="db-adm-av">A</span>
            <strong>Admin</strong>
          </div>
        </div>
        <main className="db-adm-main">{children}</main>
      </div>
    </div>
  );
}
