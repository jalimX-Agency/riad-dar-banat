import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { todayMarrakech, toISO } from "@/lib/rates";
import { setBookingStatus } from "./actions";
import { BOOKING_SOURCES } from "@/lib/admin/booking-sources";
import { ChannelLogo } from "@/components/admin/ChannelLogo";
import { getSettings } from "@/lib/settings";
import { BookingWindowHost, NewBookingButton, OpenBooking } from "@/components/admin/booking/BookingWindowHost";
import type { AdminBooking } from "@/components/admin/booking/BookingDialog";
import { BookingPill, BookingRow, SelectAllHead } from "@/components/admin/booking/rows";
import { mergeGroups } from "@/components/admin/booking/group";

export const dynamic = "force-dynamic";

const day = (d: Date) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d).replace(/\./g, "");
const money = (n: number, c: string) => `${new Intl.NumberFormat("fr-FR").format(n)} ${c === "EUR" ? "€" : c}`;
const TABS = [
  { key: "", label: "Toutes" },
  { key: "REQUESTED", label: "En attente" },
  { key: "PAYMENT_PENDING", label: "Paiement en attente" },
  { key: "PAYMENT_REVIEW", label: "Paiement en vérification" },
  { key: "CONFIRMED", label: "Confirmées" },
  { key: "CANCELLED", label: "Annulées" },
];

export default async function AdminBookings({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; source?: string; new?: string; booking?: string }> }) {
  await requireUser();
  const { status = "", q = "", source = "", new: isNew = "", booking: openId = "" } = await searchParams;
  const today = todayMarrakech();
  // one round trip: bookings, rooms and (cached) settings together
  const [all, rooms, settings] = await Promise.all([
    db.booking.findMany({
      orderBy: [{ checkIn: "asc" }, { createdAt: "desc" }],
      select: { id: true, roomId: true, checkIn: true, checkOut: true, status: true, guestName: true, guests: true, guestPhone: true, guestEmail: true, totalPrice: true, depositDue: true, currency: true, notes: true, source: true, updatedAt: true, createdAt: true },
    }),
    db.room.findMany({ orderBy: { order: "asc" }, select: { id: true, slug: true, active: true, maxAdults: true, currency: true, translations: { where: { locale: "fr" }, select: { locale: true, name: true } } } }),
    getSettings(),
  ]);
  const nowMs = Date.now();
  const roomName = (r: { slug: string; translations: { locale: string; name: string }[] }) => r.translations.find((t) => t.locale === "fr")?.name ?? r.slug;
  const roomById = new Map(rooms.map((r) => [r.id, roomName(r)]));
  const updatedAt = new Map(all.map((b) => [b.id, b.updatedAt]));
  // rooms booked together (same guest, dates, channel) are one reservation: one line, one window
  const reservations = mergeGroups(
    all.map((b) => ({
      id: b.id,
      ref: b.id.slice(-8).toUpperCase(),
      roomId: b.roomId,
      checkIn: toISO(b.checkIn),
      checkOut: toISO(b.checkOut),
      nights: Math.round((b.checkOut.getTime() - b.checkIn.getTime()) / 86_400_000),
      status: b.status,
      guest: b.guestName,
      guests: b.guests,
      phone: b.guestPhone,
      email: b.guestEmail,
      total: Number(b.totalPrice),
      deposit: Number(b.depositDue),
      currency: b.currency,
      notes: b.notes,
      source: b.source,
      created: b.createdAt.toISOString(),
    })),
  );
  const roomsOf = (b: AdminBooking) => (b.members ?? [b]).map((m) => roomById.get(m.roomId) ?? "—");
  const needle = q.trim().toLowerCase();
  const bookings = reservations.filter((b) => {
    if (status && b.status !== status) return false;
    if (source && b.source !== source) return false;
    if (!needle) return true;
    const refs = (b.members ?? [b]).map((m) => m.ref).join(" ");
    if ([b.guest, b.email, b.phone ?? "", refs, ...roomsOf(b)].join(" ").toLowerCase().includes(needle)) return true;
    // phone typed any way: 06 12…, +212 6 12…, 00212…
    const digits = needle.replace(/\D/g, "").replace(/^(00)?212/, "").replace(/^0/, "");
    return digits.length >= 6 && (b.phone ?? "").replace(/\D/g, "").includes(digits);
  });
  const counts: Record<string, number> = { "": reservations.length, REQUESTED: 0, PAYMENT_PENDING: 0, PAYMENT_REVIEW: 0, CONFIRMED: 0, CANCELLED: 0 };
  for (const b of reservations) counts[b.status] = (counts[b.status] ?? 0) + 1;
  const back = `/admin/bookings${status || q ? `?${new URLSearchParams({ ...(status && { status }), ...(q && { q }) })}` : ""}`;

  const windowData: AdminBooking[] = bookings;
  const dialogRooms = rooms.filter((r) => r.active).map((r) => ({ id: r.id, name: roomName(r), maxAdults: r.maxAdults, currency: r.currency }));

  return (
    <BookingWindowHost bookings={windowData} rooms={dialogRooms} depositRate={settings.depositRate} today={toISO(today)} initial={isNew ? "new" : openId || undefined}>
      <header className="adm-pagehead">
        <div>
          <p className="adm-eyebrow">Toutes les demandes et séjours</p>
          <h1 className="adm-h1">Réservations</h1>
        </div>
        <div className="db-adm-headbtns">
          <NewBookingButton />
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
      <nav className="db-adm-tabs db-adm-tabs--src" aria-label="Filtrer par canal">
        <Link href="/admin/bookings" className={!source ? "db-adm-tab is-active" : "db-adm-tab"}>Tous les canaux</Link>
        {BOOKING_SOURCES.map((x) => (
          <Link key={x.key} href={`/admin/bookings?source=${x.key}`} className={source === x.key ? "db-adm-tab is-active" : "db-adm-tab"}>
            <ChannelLogo source={x.key} size={14} withLabel />
          </Link>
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
                  <SelectAllHead />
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
                  const ref = b.ref;
                  const nights = b.nights;
                  const roomNames = roomsOf(b);
                  const next =
                    b.status === "REQUESTED" ? { status: "PAYMENT_PENDING", label: "Demander l’acompte" }
                    : b.status === "PAYMENT_PENDING" ? { status: "PAYMENT_REVIEW", label: "Paiement reçu" }
                    : b.status === "PAYMENT_REVIEW" ? { status: "CONFIRMED", label: "✓ Confirmer" }
                    : null;
                  const ageH = Math.floor((nowMs - (updatedAt.get(b.id)?.getTime() ?? nowMs)) / 3600000);
                  const overdue = b.status === "PAYMENT_PENDING" && settings.depositDeadlineHours > 0 && ageH > settings.depositDeadlineHours;
                  return (
                    <BookingRow key={b.id} id={b.id} guest={b.guest}>
                      <td>
                        <OpenBooking id={b.id} className="db-adm-rowlink" label={`Ouvrir la réservation de ${b.guest}`}>
                          {b.guest}
                        </OpenBooking>
                        <br />
                        <span className="adm-muted">
                          réf {ref}
                          {b.phone || b.email ? ` · ${b.phone || b.email}` : ""}
                        </span>
                      </td>
                      <td>
                        {roomNames.join(" + ")}
                        <br />
                        <span className="adm-muted">
                          {roomNames.length > 1 ? `${roomNames.length} chambres · ` : ""}
                          {b.guests} pers.
                        </span>
                      </td>
                      <td className="db-adm-nowrap">
                        {day(new Date(b.checkIn))} → {day(new Date(b.checkOut))}
                        <br />
                        <span className="adm-muted">
                          {nights} nuit{nights > 1 ? "s" : ""}
                        </span>
                      </td>
                      <td className="db-adm-nowrap adm-num">
                        {money(b.total, b.currency)}
                        <br />
                        <span className="adm-muted">acompte {money(b.deposit, b.currency)}</span>
                      </td>
                      <td>
                        <BookingPill id={b.id} status={b.status} />
                        <br />
                        <ChannelLogo source={b.source} size={14} withLabel className="db-adm-src" />
                        {b.status === "PAYMENT_PENDING" && (
                          <>
                            <br />
                            <span className={overdue ? "db-adm-overdue" : "adm-muted"}>
                              {overdue ? `Délai acompte dépassé (${settings.depositDeadlineHours} h)` : `Acompte demandé il y a ${ageH < 24 ? `${ageH} h` : `${Math.floor(ageH / 24)} j`}`}
                            </span>
                            {b.source === "direct" && !settings.bankIban && (
                              <>
                                <br />
                                <span className="db-adm-overdue">IBAN non renseigné : aucun e-mail acompte (Réglages)</span>
                              </>
                            )}
                          </>
                        )}
                      </td>
                      <td>
                        <div className="db-adm-actions">
                          {next && (
                            <form action={setBookingStatus}>
                              <input type="hidden" name="id" value={b.id} />
                              <input type="hidden" name="status" value={next.status} />
                              <input type="hidden" name="back" value={back} />
                              <button type="submit" className={next.status === "CONFIRMED" ? "db-adm-act db-adm-act--ok" : "db-adm-act db-adm-act--next"}>
                                {next.label}
                              </button>
                            </form>
                          )}
                          <OpenBooking id={b.id} className="db-adm-act">
                            Détails
                          </OpenBooking>
                        </div>
                      </td>
                    </BookingRow>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="adm-muted mt-4">Cliquez sur un client pour voir, modifier ou annuler sa réservation. Cochez plusieurs lignes (Maj + clic pour une suite) pour les annuler ou les supprimer ensemble. Pour fermer des dates, utilisez le calendrier.</p>
    </BookingWindowHost>
  );
}
