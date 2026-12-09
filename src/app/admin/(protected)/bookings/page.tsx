import Link from "next/link";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { addBlockedDate, deleteBlockedDate, deleteBooking, setBookingStatus } from "./actions";

const fmt = (d: Date) => d.toISOString().slice(0, 10);
const STATUS: Record<string, { label: string; cls: string }> = {
  REQUESTED: { label: "Demande", cls: "db-adm-pill--req" },
  CONFIRMED: { label: "Confirmée", cls: "db-adm-pill--conf" },
  CANCELLED: { label: "Annulée", cls: "db-adm-pill--can" },
};
const TABS = [
  { key: "", label: "Toutes" },
  { key: "REQUESTED", label: "En attente" },
  { key: "CONFIRMED", label: "Confirmées" },
  { key: "CANCELLED", label: "Annulées" },
];

export default async function AdminBookings({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireUser();
  const { status = "", q = "" } = await searchParams;
  const [all, blocked, rooms] = await Promise.all([
    db.booking.findMany({ orderBy: [{ checkIn: "asc" }, { createdAt: "desc" }], include: { room: { include: { translations: true } } } }),
    db.blockedDate.findMany({ orderBy: { startDate: "asc" }, include: { room: { include: { translations: true } } } }),
    db.room.findMany({ orderBy: { order: "asc" }, include: { translations: true } }),
  ]);
  const roomName = (r: { slug: string; translations: { locale: string; name: string }[] }) =>
    r.translations.find((t) => t.locale === "fr")?.name ?? r.slug;
  const needle = q.trim().toLowerCase();
  const bookings = all.filter((b) => {
    if (status && b.status !== status) return false;
    if (!needle) return true;
    const ref = b.id.slice(-8).toUpperCase();
    return [b.guestName, b.guestEmail, b.guestPhone ?? "", ref, roomName(b.room)].join(" ").toLowerCase().includes(needle);
  });
  const counts: Record<string, number> = { "": all.length, REQUESTED: 0, CONFIRMED: 0, CANCELLED: 0 };
  for (const b of all) counts[b.status] = (counts[b.status] ?? 0) + 1;

  return (
    <>
      <h1 className="db-adm-h1">Réservations</h1>
      <div className="db-adm-tabs">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key ? `/admin/bookings?status=${t.key}` : "/admin/bookings"} className={status === t.key ? "db-adm-tab is-active" : "db-adm-tab"}>
            {t.label} <span className="db-adm-tab-n">{counts[t.key] ?? 0}</span>
          </Link>
        ))}
      </div>
      <section className="db-adm-card">
        <div className="db-adm-chead">
          <h2>Liste des réservations</h2>
          {q && <p className="db-adm-mut">Recherche : « {q} » — {bookings.length} résultat(s)</p>}
        </div>
        {bookings.length === 0 ? (
          <p className="db-adm-mut">Aucune réservation dans cette vue.</p>
        ) : (
          <div className="db-adm-tablewrap">
            <table className="db-adm-table">
              <thead>
                <tr>
                  <th>Référence</th><th>Client</th><th>Téléphone</th><th>Chambre</th><th>Dates</th><th>Total</th><th>Statut</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="db-adm-ref">{b.id.slice(-8).toUpperCase()}</td>
                    <td>
                      <strong>{b.guestName}</strong>
                      <br /><span className="db-adm-mut">{b.guestEmail} · {b.guests} voyageur(s){b.notes ? ` · « ${b.notes} »` : ""}</span>
                    </td>
                    <td>{b.guestPhone || "—"}</td>
                    <td>{roomName(b.room)}</td>
                    <td className="db-adm-nowrap">{fmt(b.checkIn)} → {fmt(b.checkOut)}</td>
                    <td className="db-adm-nowrap">{Number(b.totalPrice)} {b.currency}<br /><span className="db-adm-mut">acompte {Number(b.depositDue)} {b.currency}</span></td>
                    <td><span className={`db-adm-pill ${STATUS[b.status]?.cls ?? ""}`}>{STATUS[b.status]?.label ?? b.status}</span></td>
                    <td>
                      <div className="db-adm-actions">
                        {b.status !== "CONFIRMED" && (
                          <form action={setBookingStatus}>
                            <input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value="CONFIRMED" />
                            <button type="submit" className="db-adm-act db-adm-act--ok">Confirmer</button>
                          </form>
                        )}
                        {b.status !== "CANCELLED" && (
                          <form action={setBookingStatus}>
                            <input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value="CANCELLED" />
                            <button type="submit" className="db-adm-act db-adm-act--no">Annuler</button>
                          </form>
                        )}
                        {b.guestPhone && (
                          <a className="db-adm-act db-adm-act--wa" href={`https://wa.me/${b.guestPhone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a>
                        )}
                        <form action={deleteBooking}>
                          <input type="hidden" name="id" value={b.id} />
                          <button type="submit" className="db-adm-act db-adm-act--del">Supprimer</button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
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
