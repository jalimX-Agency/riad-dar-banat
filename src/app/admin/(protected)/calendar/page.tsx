import { requireUser } from "@/lib/admin/guard";
import { loadCalendar } from "@/lib/admin/control-calendar";
import { addDays, parseDay, toISO, todayMarrakech } from "@/lib/rates";
import { ControlCalendar } from "@/components/admin/calendar/ControlCalendar";

export const dynamic = "force-dynamic";

/** Every booking and closure, the price and minimum stay of every night, for all rooms, on one screen. */
export default async function AdminCalendar({ searchParams }: { searchParams: Promise<{ start?: string; view?: string; booking?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const today = todayMarrakech();
  const view = sp.view === "14" ? 14 : 31;
  // starts today: past nights can't be sold any more
  const asked = parseDay(sp.start ?? "");
  const start = asked && asked > today ? asked : today;
  const data = await loadCalendar(start, addDays(start, view));
  return <ControlCalendar data={data} today={toISO(today)} view={view} openBooking={sp.booking} />;
}
