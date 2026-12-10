"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Calculator, Loader2, Mail, MessageCircle, Pencil, Phone, X } from "lucide-react";
import type { CalBooking, CalRoom } from "@/lib/admin/control-calendar";
import { quoteStay, setStatusFromCalendar, updateBookingDetails } from "@/app/admin/(protected)/calendar/actions";
import { toast } from "@/components/admin/Toaster";
import { cn } from "@/lib/cn";
import { STATUS, money, shortDay } from "./shared";

const DAY = 86_400_000;
const nightsOf = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

/** One booking, over the calendar: details, contact, confirm / cancel, and edit in place. */
export function BookingPanel({ booking, rooms, onClose, onChanged }: { booking: CalBooking; rooms: CalRoom[]; onClose: () => void; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const room = rooms.find((r) => r.id === booking.roomId);

  return (
    <>
      <button type="button" aria-label="Fermer" onClick={onClose} className="cc-scrim" />
      <aside role="dialog" aria-modal="true" aria-label={`Réservation ${booking.ref}`} className="cc-drawer" onKeyDown={(e) => e.key === "Escape" && onClose()}>
        <div className="cc-drawer-form">
          <div className="cc-drawer-head">
            <div>
              <p className="adm-eyebrow">Réservation · réf {booking.ref}</p>
              <h2>{editing ? "Modifier la réservation" : booking.guest}</h2>
            </div>
            <button type="button" onClick={onClose} className="adm-iconbtn" aria-label="Fermer">
              <X aria-hidden="true" />
            </button>
          </div>
          {editing ? (
            <EditForm booking={booking} rooms={rooms} onCancel={() => setEditing(false)} onSaved={onChanged} />
          ) : (
            <Details booking={booking} room={room} onEdit={() => setEditing(true)} onChanged={onChanged} />
          )}
        </div>
      </aside>
    </>
  );
}

function Details({ booking, room, onEdit, onChanged }: { booking: CalBooking; room?: CalRoom; onEdit: () => void; onChanged: () => void }) {
  const [pending, start] = useTransition();
  const act = (status: "PAYMENT_PENDING" | "PAYMENT_REVIEW" | "CONFIRMED" | "CANCELLED") =>
    start(async () => {
      if (status === "CANCELLED" && !window.confirm(`Annuler la réservation de ${booking.guest} ? Le client reçoit un e-mail et les nuits redeviennent libres.`)) return;
      const r = await setStatusFromCalendar(booking.id, status);
      toast(r.ok ? "success" : "error", r.ok ? r.message : r.error);
      if (r.ok) onChanged();
    });
  const wa = booking.phone.replace(/\D/g, "");

  return (
    <>
      <span className={cn("adm-pill", booking.status === "CONFIRMED" ? "adm-pill--ok" : booking.status === "PAYMENT_PENDING" ? "adm-pill--pay" : booking.status === "PAYMENT_REVIEW" ? "adm-pill--rev" : "adm-pill--warn")}>{STATUS[booking.status].label}</span>

      <dl className="cc-dl">
        <dt>Chambre</dt>
        <dd>{room?.name ?? "—"}</dd>
        <dt>Séjour</dt>
        <dd>
          {shortDay(booking.checkIn)} → {shortDay(booking.checkOut)} · {booking.nights} nuit{booking.nights > 1 ? "s" : ""}
        </dd>
        <dt>Personnes</dt>
        <dd>{booking.guests}</dd>
        <dt>Montant</dt>
        <dd className="adm-num">{money(booking.total, booking.currency)}</dd>
        <dt>Acompte</dt>
        <dd className="adm-num">{money(booking.deposit, booking.currency)}</dd>
        {booking.notes && (
          <>
            <dt>Message</dt>
            <dd className="cc-notes">{booking.notes}</dd>
          </>
        )}
      </dl>

      <div className="cc-contact">
        {booking.phone && (
          <a className="adm-btn" href={`tel:${booking.phone.replace(/[^+\d]/g, "")}`}>
            <Phone aria-hidden="true" /> Appeler
          </a>
        )}
        {wa && (
          <a className="adm-btn" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden="true" /> WhatsApp
          </a>
        )}
        {booking.email && (
          <a className="adm-btn" href={`mailto:${booking.email}`}>
            <Mail aria-hidden="true" /> E-mail
          </a>
        )}
      </div>

      <div className="cc-drawer-foot">
        {booking.status === "REQUESTED" && (
          <button type="button" disabled={pending} onClick={() => act("PAYMENT_PENDING")} className="adm-btn adm-btn--primary">
            {pending && <Loader2 className="adm-spin" aria-hidden="true" />}
            → Paiement en attente
          </button>
        )}
        {booking.status === "PAYMENT_PENDING" && (
          <button type="button" disabled={pending} onClick={() => act("PAYMENT_REVIEW")} className="adm-btn adm-btn--primary">
            {pending && <Loader2 className="adm-spin" aria-hidden="true" />}
            → Paiement en vérification
          </button>
        )}
        {booking.status === "PAYMENT_REVIEW" && (
          <>
            <button type="button" disabled={pending} onClick={() => act("PAYMENT_PENDING")} className="adm-btn">
              ← Paiement en attente
            </button>
            <button type="button" disabled={pending} onClick={() => act("CONFIRMED")} className="adm-btn adm-btn--primary">
              {pending && <Loader2 className="adm-spin" aria-hidden="true" />}
              ✓ Confirmer le paiement
            </button>
          </>
        )}
        {(booking.status === "REQUESTED" || booking.status === "PAYMENT_PENDING") && (
          <button type="button" disabled={pending} onClick={() => act("CONFIRMED")} className="adm-btn">
            Confirmer directement
          </button>
        )}
        <button type="button" disabled={pending} onClick={onEdit} className="adm-btn">
          <Pencil aria-hidden="true" /> Modifier
        </button>
        <button type="button" disabled={pending} onClick={() => act("CANCELLED")} className="adm-btn adm-btn--danger cc-push">
          Annuler la réservation
        </button>
      </div>
      <Link href={`/admin/bookings?q=${booking.ref}`} className="cc-linkbtn">
        Voir dans la liste des réservations
      </Link>
    </>
  );
}

function EditForm({ booking, rooms, onCancel, onSaved }: { booking: CalBooking; rooms: CalRoom[]; onCancel: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    roomId: booking.roomId,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guests: booking.guests,
    guestName: booking.guest,
    guestEmail: booking.email,
    guestPhone: booking.phone,
    total: booking.total,
    notes: booking.notes,
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [quoting, startQuote] = useTransition();
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const nights = nightsOf(f.checkIn, f.checkOut);
  const room = rooms.find((r) => r.id === f.roomId);
  const stayChanged = f.roomId !== booking.roomId || f.checkIn !== booking.checkIn || f.checkOut !== booking.checkOut || f.guests !== booking.guests;

  const recalc = () =>
    startQuote(async () => {
      const r = await quoteStay(f.roomId, f.checkIn, f.checkOut, f.guests);
      if (r.ok) {
        set("total", r.total);
        setError(null);
      } else setError(r.error);
    });

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startSave(async () => {
      const r = await updateBookingDetails({ id: booking.id, ...f });
      if (!r.ok) return setError(r.error);
      toast("success", r.message);
      onSaved();
    });
  };

  return (
    <form onSubmit={save} className="cc-edit" noValidate>
      <fieldset className="cc-box">
        <legend>Séjour</legend>
        <label className="cc-label">
          Chambre
          <select aria-label="Chambre" value={f.roomId} onChange={(e) => set("roomId", e.target.value)}>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} · {r.maxAdults} pers. max
              </option>
            ))}
          </select>
        </label>
        <div className="cc-two">
          <label className="cc-label">
            Arrivée
            <input type="date" required value={f.checkIn} onChange={(e) => set("checkIn", e.target.value)} />
          </label>
          <label className="cc-label">
            Départ
            <input type="date" required min={f.checkIn} value={f.checkOut} onChange={(e) => set("checkOut", e.target.value)} />
          </label>
        </div>
        <div className="cc-two">
          <label className="cc-label">
            Personnes
            <input type="number" min={1} max={12} inputMode="numeric" value={f.guests} onChange={(e) => set("guests", Number(e.target.value))} />
          </label>
          <p className="cc-hint">
            {nights > 0 ? `${nights} nuit${nights > 1 ? "s" : ""}` : "Le départ doit être après l’arrivée"}
            {room && f.guests > room.maxAdults && <span className="cc-warn"> · plus que la capacité ({room.maxAdults})</span>}
          </p>
        </div>
      </fieldset>

      <fieldset className="cc-box">
        <legend>Montant</legend>
        <div className="cc-two cc-two--end">
          <label className="cc-label">
            Total · {booking.currency === "EUR" ? "€" : booking.currency}
            <input type="number" min={0} step="0.01" inputMode="decimal" value={f.total} onChange={(e) => set("total", Number(e.target.value))} />
          </label>
          <button type="button" className="adm-btn" onClick={recalc} disabled={quoting || nights < 1}>
            {quoting ? <Loader2 className="adm-spin" aria-hidden="true" /> : <Calculator aria-hidden="true" />} Recalculer au tarif du site
          </button>
        </div>
        {stayChanged && <p className="cc-hint">Le séjour a changé : vérifiez le montant ou recalculez-le.</p>}
        <p className="cc-hint">L’acompte est recalculé à partir du total.</p>
      </fieldset>

      <fieldset className="cc-box">
        <legend>Client</legend>
        <label className="cc-label">
          Nom
          <input required autoComplete="off" value={f.guestName} onChange={(e) => set("guestName", e.target.value)} />
        </label>
        <div className="cc-two">
          <label className="cc-label">
            E-mail
            <input type="email" required autoComplete="off" value={f.guestEmail} onChange={(e) => set("guestEmail", e.target.value)} />
          </label>
          <label className="cc-label">
            Téléphone
            <input type="tel" autoComplete="off" value={f.guestPhone} onChange={(e) => set("guestPhone", e.target.value)} />
          </label>
        </div>
        <label className="cc-label">
          Note
          <textarea rows={3} value={f.notes} onChange={(e) => set("notes", e.target.value)} />
        </label>
      </fieldset>

      {error && (
        <p role="alert" className="adm-alert adm-alert--danger">
          {error}
        </p>
      )}
      <div className="cc-drawer-foot">
        <button type="submit" disabled={saving || nights < 1} className="adm-btn adm-btn--primary">
          {saving && <Loader2 className="adm-spin" aria-hidden="true" />}
          Enregistrer
        </button>
        <button type="button" disabled={saving} onClick={onCancel} className="adm-btn">
          Retour
        </button>
      </div>
      <p className="cc-hint">Le client n’est pas prévenu automatiquement de ces changements.</p>
    </form>
  );
}
