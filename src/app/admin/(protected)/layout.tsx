import { AdminNav } from "@/components/admin/AdminNav";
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
      <main className="db-adm-main">{children}</main>
    </div>
  );
}
