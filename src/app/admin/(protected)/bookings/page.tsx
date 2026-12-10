import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { todayMarrakech, toISO } from "@/lib/rates";
import { createManualBooking, deleteBooking, setBookingStatus } from "./actions";
import { BOOKING_SOURCES, sourceLabel } from "@/lib/admin/booking-sources";
import { getSettings } from "@/lib/settings";

const day = (d: Date) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d).replace(/\./g, "");
const money = (n: number, c: string) => `${new Intl.NumberFormat("fr-FR").format(n)} ${c === "EUR" ? "€" : c}`;
const STATUS: Record<string, { label: string; cls: string }> = {
  REQUESTED: { label: "En attente", cls: "db-adm-pill--req" },
  PAYMENT_PENDING: { label: "Paiement en attente", cls: "db-adm-pill--pay" },
  PAYMENT_REVIEW: { label: "Paiement en vérification", cls: "db-adm-pill--rev" },
  CONFIRMED: { label: "Confirmée", cls: "db-adm-pill--conf" },
  CANCELLED: { label: "Annulée", cls: "db-adm-pill--can" },
};
const TABS = [
  { key: "", label: "Toutes" },
  { key: "REQUESTED", label: "En attente" },
  { key: "PAYMENT_PENDING", label: "Paiement en attente" },
  { key: "PAYMENT_REVIEW", label: "Paiement en vérification" },
  { key: "CONFIRMED", label: "Confirmées" },
  { key: "CANCELLED", label: "Annulées" },
];

export default async function AdminBookings({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; source?: string; new?: string; err?: string; added?: string }> }) {
  await requireUser();
  const { status = "", q = "", source = "", new: isNew = "", err = "", added = "" } = await searchParams;
  const today = todayMarrakech();
  const all = await db.booking.findMany({ orderBy: [{ checkIn: "asc" }, { createdAt: "desc" }], include: { room: { include: { translations: true } } } });
  const rooms = await db.room.findMany({ where: { active: true }, orderBy: { order: "asc" }, include: { translations: true } });
  const settings = await getSettings();
  const nowMs = Date.now();
  const roomName = (r: { slug: string; translations: { locale: string; name: string }[] }) => r.translations.find((t) => t.locale === "fr")?.name ?? r.slug;
  const needle = q.trim().toLowerCase();
  const bookings = all.filter((b) => {
    if (status && b.status !== status) return false;
    if (source && (b as { source?: string }).source !== source) return false;
    if (!needle) return true;
    const ref = b.id.slice(-8).toUpperCase();
    return [b.guestName, b.guestEmail, b.guestPhone ?? "", ref, roomName(b.room)].join(" ").toLowerCase().includes(needle);
  });
  const counts: Record<string, number> = { "": all.length, REQUESTED: 0, PAYMENT_PENDING: 0, PAYMENT_REVIEW: 0, CONFIRMED: 0, CANCELLED: 0 };
  for (const b of all) counts[b.status] = (counts[b.status] ?? 0) + 1;
  const back = `/admin/bookings${status || q ? `?${new URLSearchParams({ ...(status && { status }), ...(q && { q }) })}` : ""}`;

  const ERR: Record<string, string> = { missing: "Chambre et nom du client requis.", room: "Chambre introuvable.", taken: "Cette chambre est déjà réservée ou fermée sur ces dates.", dates: "Dates invalides.", past: "La date d'arrivée est passée.", nights: "Séjour trop court ou trop long.", guests: "Nombre de voyageurs invalide." };
  return (
    <>
      <header className="adm-pagehead">
        <div>
          <p className="adm-eyebrow">Toutes les demandes et séjours</p>
          <h1 className="adm-h1">Réservations</h1>
        </div>
        <div className="db-adm-headbtns">
          <Link href="/admin/bookings?new=1" className="adm-btn adm-btn--gold">+ Nouvelle réservation</Link>
          <Link href="/admin/calendar" className="adm-btn">
            <CalendarDays aria-hidden="true" /> Calendrier et fermetures
          </Link>
        </div>
      </header>
      <nav className="db-adm-tabs" aria-label="Filtrer par statut">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key ? `/admin/bookings?status=${t.key}` : "/admin/bookings"}
            aria-current={status === t.key ? "page" : undefined}
            className={status === t.key ? "db-adm-tab is-active" : "db-adm-tab"}
          >
            {t.label} <span className="db-adm-tab-n">{counts[t.key] ?? 0}</span>
          </Link>
        ))}
      </nav>
      {added && <p className="db-adm-ok">Réservation ajoutée. Elle bloque les dates de la chambre comme une réservation du site.</p>}
      {isNew && (
        <section className="adm-panel db-adm-newform" aria-label="Nouvelle réservation manuelle">
          <h2 className="db-adm-newform-h">Nouvelle réservation (autre canal)</h2>
          <p className="adm-muted">Pour une réservation reçue par Booking.com, Airbnb, WhatsApp, téléphone ou sur place. Le prix est calculé automatiquement si vous laissez le montant vide.</p>
          {err && <p className="db-adm-err">{ERR[err] ?? "Vérifiez les informations."}</p>}
          <form action={createManualBooking} className="db-adm-formgrid">
            <label>Chambre
              <select name="roomId" required>{rooms.map((r) => <option key={r.id} value={r.id}>{roomName(r)}</option>)}</select>
            </label>
            <label>Canal
              <select name="source" defaultValue="booking">{BOOKING_SOURCES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
            </label>
            <label>Arrivée<input type="date" name="checkIn" required /></label>
            <label>Départ<input type="date" name="checkOut" required /></label>
            <label>Voyageurs<input type="number" name="guests" min="1" max="6" defaultValue="2" required /></label>
            <label>Statut
              <select name="status" defaultValue="CONFIRMED"><option value="CONFIRMED">Confirmée</option><option value="REQUESTED">En attente</option><option value="PAYMENT_PENDING">Paiement en attente</option><option value="PAYMENT_REVIEW">Paiement en vérification</option></select>
            </label>
            <label>Nom du client<input name="guestName" required /></label>
            <label>Téléphone / WhatsApp<input name="guestPhone" /></label>
            <label>E-mail (optionnel)<input type="email" name="guestEmail" /></label>
            <label>Montant total € (optionnel)<input name="totalPrice" inputMode="decimal" placeholder="auto" /></label>
            <label className="db-adm-wide">Notes<input name="notes" placeholder="Référence Booking/Airbnb, demandes…" /></label>
            <div className="db-adm-formbtns">
              <button type="submit" className="adm-btn adm-btn--gold">Ajouter la réservation</button>
              <Link href="/admin/bookings" className="adm-btn">Annuler</Link>
            </div>
          </form>
        </section>
      )}
      <nav className="db-adm-tabs db-adm-tabs--src" aria-label="Filtrer par canal">
        <Link href="/admin/bookings" className={!source ? "db-adm-tab is-active" : "db-adm-tab"}>Tous les canaux</Link>
        {BOOKING_SOURCES.map((x) => (
          <Link key={x.key} href={`/admin/bookings?source=${x.key}`} className={source === x.key ? "db-adm-tab is-active" : "db-adm-tab"}>{x.label}</Link>
        ))}
      </nav>
      <section className="adm-panel" aria-label="Liste des réservations">
        {q && (
          <p className="adm-muted mb-3">
            Recherche « {q} » : {bookings.length} résultat{bookings.length > 1 ? "s" : ""} ·{" "}
            <Link href={status ? `/admin/bookings?status=${status}` : "/admin/bookings"} className="adm-more">
              effacer
            </Link>
          </p>
        )}
        {bookings.length === 0 ? (
          <p className="adm-empty">{q ? "Aucune réservation ne correspond à cette recherche." : "Aucune réservation dans cette vue."}</p>
        ) : (
          <div className="db-adm-tablewrap">
            <table className="db-adm-table">
              <thead>
                <tr>
                  <th scope="col">Client</th>
                  <th scope="col">Chambre</th>
                  <th scope="col">Séjour</th>
                  <th scope="col">Montant</th>
                  <th scope="col">Statut</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => {
                  const ref = b.id.slice(-8).toUpperCase();
                  const nights = Math.round((b.checkOut.getTime() - b.checkIn.getTime()) / 86_400_000);
                  const editable = b.status !== "CANCELLED" && b.checkOut > today;
                  const calStart = toISO(b.checkIn > today ? b.checkIn : today);
                  return (
                    <tr key={b.id}>
                      <td>
                        <strong>{b.guestName}</strong>
                        <br />
                        <span className="adm-muted">
                          réf {ref} · {b.guestPhone || b.guestEmail}
                        </span>
                        {b.notes && <span className="db-adm-note">« {b.notes} »</span>}
                      </td>
                      <td>
                        {roomName(b.room)}
                        <br />
                        <span className="adm-muted">
                          {b.guests} pers.
                        </span>
                      </td>
                      <td className="db-adm-nowrap">
                        {day(b.checkIn)} → {day(b.checkOut)}
                        <br />
                        <span className="adm-muted">
                          {nights} nuit{nights > 1 ? "s" : ""}
                        </span>
                      </td>
                      <td className="db-adm-nowrap adm-num">
                        {money(Number(b.totalPrice), b.currency)}
                        <br />
                        <span className="adm-muted">acompte {money(Number(b.depositDue), b.currency)}</span>
                      </td>
                      <td>
                        <span className={`db-adm-pill ${STATUS[b.status]?.cls ?? ""}`}>{STATUS[b.status]?.label ?? b.status}</span>
                        <br />
                        <span className="db-adm-src">{sourceLabel((b as { source?: string }).source ?? "direct")}</span>
                        {b.status === "PAYMENT_PENDING" && (() => {
                          const src = (b as { source?: string }).source ?? "direct";
                          const ageH = Math.floor((nowMs - b.updatedAt.getTime()) / 3600000);
                          const overdue = settings.depositDeadlineHours > 0 && ageH > settings.depositDeadlineHours;
                          return (
                            <>
                              <br />
                              <span className={overdue ? "db-adm-overdue" : "adm-muted"}>
                                {overdue ? `Délai acompte dépassé (${settings.depositDeadlineHours} h) — relancez ou annulez` : `Acompte demandé il y a ${ageH < 24 ? `${ageH} h` : `${Math.floor(ageH / 24)} j`}`}
                              </span>
                              {src !== "direct" && <><br /><span className="adm-muted">Canal externe : acompte via le canal, pas d&apos;e-mail automatique</span></>}
                              {src === "direct" && !settings.bankIban && <><br /><span className="db-adm-overdue">IBAN non renseigné : aucun e-mail acompte envoyé (Réglages → Paiement acompte)</span></>}
                            </>
                          );
                        })()}
                      </td>
                      <td>
                        <div className="db-adm-actions">
                          {b.status === "REQUESTED" && (
                            <form action={setBookingStatus}>
                              <input type="hidden" name="id" value={b.id} />
                              <input type="hidden" name="status" value="PAYMENT_PENDING" />
                              <input type="hidden" name="back" value={back} />
                              <button type="submit" className="db-adm-act db-adm-act--next">→ Paiement en attente</button>
                            </form>
                          )}
                          {b.status === "PAYMENT_PENDING" && (
                            <form action={setBookingStatus}>
                              <input type="hidden" name="id" value={b.id} />
                              <input type="hidden" name="status" value="PAYMENT_REVIEW" />
                              <input type="hidden" name="back" value={back} />
                              <button type="submit" className="db-adm-act db-adm-act--next">→ Paiement en vérification</button>
                            </form>
                          )}
                          {b.status === "PAYMENT_PENDING" && ((b as { source?: string }).source ?? "direct") === "direct" && b.guestEmail && settings.bankIban && (
                            <form action={setBookingStatus}>
                              <input type="hidden" name="id" value={b.id} />
                              <input type="hidden" name="status" value="PAYMENT_PENDING" />
                              <input type="hidden" name="back" value={back} />
                              <button type="submit" className="db-adm-act">Renvoyer l&apos;e-mail acompte</button>
                            </form>
                          )}
                          {b.status === "PAYMENT_REVIEW" && (
                            <form action={setBookingStatus}>
                              <input type="hidden" name="id" value={b.id} />
                              <input type="hidden" name="status" value="PAYMENT_PENDING" />
                              <input type="hidden" name="back" value={back} />
                              <button type="submit" className="db-adm-act">← Paiement en attente</button>
                            </form>
                          )}
                          {(b.status === "REQUESTED" || b.status === "PAYMENT_PENDING" || b.status === "PAYMENT_REVIEW") && (
                            <form action={setBookingStatus}>
                              <input type="hidden" name="id" value={b.id} />
                              <input type="hidden" name="status" value="CONFIRMED" />
                              <input type="hidden" name="back" value={back} />
                              <button type="submit" className="db-adm-act db-adm-act--ok">
                                {b.status === "PAYMENT_REVIEW" ? "✓ Confirmer le paiement" : "Confirmer directement"}
                              </button>
                            </form>
                          )}
                          {editable && (
                            <Link className="db-adm-act" href={`/admin/calendar?start=${calStart}&booking=${b.id}`}>
                              Modifier
                            </Link>
                          )}
                          {b.guestPhone && (
                            <a className="db-adm-act" href={`https://wa.me/${b.guestPhone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer">
                              WhatsApp
                            </a>
                          )}
                          {b.status !== "CANCELLED" && (
                            <form action={setBookingStatus}>
                              <input type="hidden" name="id" value={b.id} />
                              <input type="hidden" name="status" value="CANCELLED" />
                              <input type="hidden" name="back" value={back} />
                              <ConfirmSubmit message={`Annuler la réservation de ${b.guestName} ? Le client reçoit un e-mail.`} className="db-adm-act db-adm-act--no">
                                Annuler
                              </ConfirmSubmit>
                            </form>
                          )}
                          {b.status === "CANCELLED" && (
                            <form action={deleteBooking}>
                              <input type="hidden" name="id" value={b.id} />
                              <ConfirmSubmit message={`Supprimer définitivement la réservation de ${b.guestName} ? Cette action est irréversible.`} className="db-adm-act db-adm-act--del">
                                Supprimer
                              </ConfirmSubmit>
                            </form>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="adm-muted mt-4">Pour fermer des dates ou modifier une réservation, utilisez le calendrier : glissez sur les nuits, ou cliquez sur une réservation.</p>
    </>
  );
}
