import { KeepSession } from "@/components/admin/KeepSession";
import { requireUser } from "@/lib/admin/guard";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      <KeepSession />
      <main className="wrap py-12">{children}</main>
    </>
  );
}
