import { AdminNav } from "@/components/admin/AdminNav";
import { KeepSession } from "@/components/admin/KeepSession";
import { requireUser } from "@/lib/admin/guard";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      <KeepSession />
      <main className="wrap py-12">
        <AdminNav />
        <div className="pt-10">{children}</div>
      </main>
    </>
  );
}
