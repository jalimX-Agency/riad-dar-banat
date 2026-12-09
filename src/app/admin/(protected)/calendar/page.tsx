import Link from "next/link";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { toggleBlockedDay } from "./actions";

const DAY = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

export default async function AdminCalendar({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  await requireUser();
  const { m } = await searchParams;
  const now = new Date();
  const [y, mo] = (m && /^\d{4}-\d{2}$/.test(m) ? m : iso(now).slice(0, 7)).split("-").map(Number);
  const monthStart = new Date(Date.UTC(y, mo - 1, 1));
  const monthEnd = new Date(Date.UTC(y, mo, 1));
  const days = Math.round((monthEnd.getTime() - monthStart.getTime()) / DAY);
  const prev = iso(new Date(Date.UTC(y, mo - 2, 1))).slice(0, 7);
  const next = iso(monthEnd).slice(0, 7);
  const today = iso(now);
  const monthLabel = monthStart.toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

  const [rooms, bookings, blocked] = await Promise.all([
    db.room.findMany({ orderBy: { order: "asc" }, include: { translations: true } }),
    db.booking.findMany({ where: { status: { in: ["REQUESTED", "CONFIRMED"] }, checkIn: { lt: monthEnd }, checkOut: { gt: monthStart } } }),
    db.blockedDate.findMany({ where: { startDate: { lt: monthEnd }, endDate: { gt: monthStart } } }),
  ]);
  const roomName = (r: { slug: string; translations: { locale: string; name: string }[] }) =>
    r.translations.find((t) => t.locale === "fr")?.name ?? r.slug;

  const cellState = (roomId: string, dayIso: string) => {
    const t = new Date(`${dayIso}T00:00:00.000Z`).getTime();
    const b = bookings.find((x) => x.roomId === roomId && x.checkIn.getTime() <= t && x.checkOut.getTime() > t);
    if (b) return { kind: b.status === "CONFIRMED" ? "confirmed" : "requested", label: `${b.guestName} · ${iso(b.checkIn)} → ${iso(b.checkOut)}` };
    const bl = blocked.find((x) => (x.roomId === roomId || x.roomId === null) && x.startDate.getTime() <= t && x.endDate.getTime() > t);
    if (bl) return { kind: "blocked", label: bl.reason || "Bloqué" };
    return { kind: "free", label: "Libre — cliquer pour bloquer" };
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-display-m">Calendrier des disponibilités</h1>
        <span className="flex items-center gap-2">
          <Link className="db-cal-nav" href={`/admin/calendar?m=${prev}`}>←</Link>
          <strong className="capitalize">{monthLabel}</strong>
          <Link className="db-cal-nav" href={`/admin/calendar?m=${next}`}>→</Link>
        </span>
      </div>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-small">
        <span><i className="db-cal-dot db-cal-confirmed" /> Confirmée</span>
        <span><i className="db-cal-dot db-cal-requested" /> Demande en attente</span>
        <span><i className="db-cal-dot db-cal-blocked" /> Bloqué</span>
        <span><i className="db-cal-dot db-cal-free" /> Libre (cliquer pour bloquer/débloquer)</span>
      </p>
      <div className="db-cal-scroll mt-6">
        <table className="db-cal">
          <thead>
            <tr>
              <th className="db-cal-room">Chambre</th>
              {Array.from({ length: days }, (_, i) => {
                const d = new Date(monthStart.getTime() + i * DAY);
                const dow = d.toLocaleDateString("fr-FR", { weekday: "narrow", timeZone: "UTC" });
                return (
                  <th key={i} className={iso(d) === today ? "db-cal-today" : ""}>
                    <span>{dow}</span>
                    <span>{i + 1}</span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r.id}>
                <th className="db-cal-room">{roomName(r)}</th>
                {Array.from({ length: days }, (_, i) => {
                  const d = new Date(monthStart.getTime() + i * DAY);
                  const dayIso = iso(d);
                  const st = cellState(r.id, dayIso);
                  const past = dayIso < today;
                  return (
                    <td key={i} className={`db-cal-cell db-cal-${st.kind}${past ? " db-cal-past" : ""}`} title={st.label}>
                      {st.kind === "confirmed" || st.kind === "requested" ? (
                        <Link href="/admin/bookings" aria-label={st.label} className="db-cal-link" />
                      ) : (
                        <form action={toggleBlockedDay}>
                          <input type="hidden" name="roomId" value={r.id} />
                          <input type="hidden" name="day" value={dayIso} />
                          <input type="hidden" name="month" value={iso(monthStart).slice(0, 7)} />
                          <button type="submit" aria-label={`${roomName(r)} ${dayIso} — ${st.label}`} className="db-cal-link" />
                        </form>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-small text-ink-muted">
        Les réservations confirmées bloquent les dates pour les visiteurs du site. Les demandes en attente (or) ne bloquent pas encore — confirmez-les dans <Link href="/admin/bookings" className="underline">Réservations</Link>. Pour une réservation Booking.com, bloquez les dates ici d&apos;un clic.
      </p>
    </>
  );
}
