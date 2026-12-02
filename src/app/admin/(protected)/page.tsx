import { requireUser } from "@/lib/admin/guard";

// TODO: rooms, bookings, content, settings
export default async function AdminHome() {
  await requireUser();
  return <h1 className="text-display-m">Tableau de bord</h1>;
}
