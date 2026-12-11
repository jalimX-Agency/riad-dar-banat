import { AdminNav } from "@/components/admin/AdminNav";
import { KeepSession } from "@/components/admin/KeepSession";
import { Toaster } from "@/components/admin/Toaster";
import { ConfirmHost } from "@/components/admin/ConfirmDialog";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const [pendingBookings, unreadMessages] = await Promise.all([
    db.booking.count({ where: { status: { in: ["REQUESTED", "PAYMENT_REVIEW"] } } }).catch(() => 0),
    db.message.count({ where: { readAt: null } }).catch(() => 0),
  ]);
  return (
    <div className="db-admin">
      <a href="#adm-main" className="db-adm-skip">
        Aller au contenu
      </a>
      <KeepSession />
      <Toaster />
      <ConfirmHost />
      <AdminNav pendingBookings={pendingBookings} unreadMessages={unreadMessages} />
      <div className="db-adm-wrap">
        <main id="adm-main" className="db-adm-main">
          {children}
        </main>
      </div>
    </div>
  );
}
