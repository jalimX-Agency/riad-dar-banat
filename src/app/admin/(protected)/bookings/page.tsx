import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { addBlockedDate, deleteBlockedDate, deleteBooking, setBookingStatus } from "./actions";

const fmt = (d: Date) => d.toISOString().slice(0, 10);
const STATUS_FR: Record<string, string> = { REQUESTED: "Demande", CONFIRMED: "Confirmée", CANCELLED: "Annulée" };

export default async function AdminBookings() {
  await requireUser();
  const [bookings, blocked, rooms] = await Promise.all([
    db.booking.findMany({ orderBy: [{ checkIn: "asc" }, { createdAt: "desc" }], include: { room: { include: { translations: true } } } }),
    db.blockedDate.findMany({ orderBy: { startDate: "asc" }, include: { room: { include: { translations: true } } } }),
    db.room.findMany({ orderBy: { order: "asc" }, include: { translations: true } }),
  ]);
  const roomName = (r: { slug: string; translations: { locale: string; name: string }[] }) =>
    r.translations.find((t) => t.locale === "fr")?.name ?? r.slug;

  return (
    <>
      <h1 className="text-display-m">Réservations</h1>
      <div className="mt-8 grid gap-3">
        {bookings.map((b) => (
          <article key={b.id} className="grid gap-2 border-t border-line pt-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <strong>{b.guestName}</strong>
              <span>{roomName(b.room)}</span>
              <span className="tabular-nums">
                {fmt(b.checkIn)} → {fmt(b.checkOut)}
              </span>
              <span>{b.guests} voyageur(s)</span>
              <span className="tabular-nums">
                {Number(b.totalPrice)} {b.currency} · acompte {Number(b.depositDue)} {b.currency}
              </span>
              <span className="font-semibold text-accent-text">{STATUS_FR[b.status] ?? b.status}</span>
            </div>
            <p className="text-ink-muted">
              {b.guestEmail}
              {b.guestPhone && <> · {b.guestPhone}</>}
              {b.notes && <> · « {b.notes} »</>}
            </p>
            <div className="flex flex-wrap gap-3">
              {b.status !== "CONFIRMED" && (
                <form action={setBookingStatus}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="status" value="CONFIRMED" />
                  <button type="submit" className="db-btn db-btn--main">
                    Confirmer
                  </button>
                </form>
              )}
              {b.status !== "CANCELLED" && (
                <form action={setBookingStatus}>
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="status" value="CANCELLED" />
                  <button type="submit" className="db-btn db-btn--line">
                    Annuler
                  </button>
                </form>
              )}
              <form action={deleteBooking}>
                <input type="hidden" name="id" value={b.id} />
                <button type="submit" className="db-btn db-btn--text">
                  Supprimer
                </button>
              </form>
            </div>
          </article>
        ))}
        {bookings.length === 0 && <p className="text-ink-muted">Aucune réservation pour le moment.</p>}
      </div>

      <h2 className="mt-16 text-display-m">Dates bloquées</h2>
      <form action={addBlockedDate} className="mt-6 grid max-w-[860px] gap-4 border border-line p-5 sm:grid-cols-2">
        <label className="db-field">
          Chambre
          <select name="roomId" defaultValue="house">
            <option value="house">Toute la maison</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {roomName(r)}
              </option>
            ))}
          </select>
        </label>
        <label className="db-field">
          Raison
          <input name="reason" />
        </label>
        <label className="db-field">
          Du
          <input name="startDate" type="date" required />
        </label>
        <label className="db-field">
          Au (jour de départ libre)
          <input name="endDate" type="date" required />
        </label>
        <button type="submit" className="db-btn db-btn--main justify-self-start">
          Bloquer ces dates
        </button>
      </form>
      <div className="mt-8 grid gap-3">
        {blocked.map((b) => (
          <div key={b.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-4">
            <strong>{b.room ? roomName(b.room) : "Toute la maison"}</strong>
            <span className="tabular-nums">
              {fmt(b.startDate)} → {fmt(b.endDate)}
            </span>
            {b.reason && <span className="text-ink-muted">{b.reason}</span>}
            <form action={deleteBlockedDate} className="ml-auto">
              <input type="hidden" name="id" value={b.id} />
              <button type="submit" className="db-btn db-btn--text">
                Retirer
              </button>
            </form>
          </div>
        ))}
        {blocked.length === 0 && <p className="text-ink-muted">Aucune date bloquée.</p>}
      </div>
    </>
  );
}
