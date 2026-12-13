"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Calculator, Check, FileText, Link2, Loader2, Mail, MessageCircle, Minus, Pencil, Phone, Plus, Trash2, X } from "lucide-react";
import type { CalBooking, CalRoom } from "@/lib/admin/control-calendar";
import { createBooking, deleteCancelledBooking, quoteStay, setStatusFromCalendar, updateBookingDetails } from "@/app/admin/(protected)/calendar/actions";
import { BOOKING_SOURCES, sourceLabel } from "@/lib/admin/booking-sources";
import { toast } from "@/components/admin/Toaster";
import { cn } from "@/lib/cn";
import { ChannelLogo } from "@/components/admin/ChannelLogo";
import { guestBookingLink } from "@/app/admin/(protected)/bookings/actions";
import { confirmDialog } from "@/components/admin/ConfirmDialog";
import { useBookingRows } from "./rows";

export type AdminBooking = Omit<CalBooking, "status"> & {
  status: CalBooking["status"] | "CANCELLED";
  /** ISO time the booking was made: the first room of a reservation leads it */
  created?: string;
  /** every room of a reservation booked together (lead first); absent for a single room */
  members?: AdminBooking[];
};
export type DialogRoom = Pick<CalRoom, "id" | "name" | "maxAdults" | "currency">;

type Props = {
  rooms: DialogRoom[];
  depositRate: number;
  today: string;
  onClose: () => void;
  /** after any saved change: the page reloads its data */
  onChanged: () => void;
} & ({ mode: "view"; booking: AdminBooking } | { mode: "create"; booking?: undefined; preset?: Partial<Pick<AdminBooking, "roomId" | "checkIn" | "checkOut">> });

const DAY = 86_400_000;
const nightsOf = (a: string, b: string) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / DAY) : 0);
const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const money = (n: number, c: string) => `${nf.format(n)} ${c === "EUR" ? "€" : c}`;
const longDay = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)).replace(/\./g, "");
const nextIso = (iso: string, n = 1) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

const STEPS = [
  { key: "REQUESTED", label: "Demande" },
  { key: "PAYMENT_PENDING", label: "Acompte demandé" },
  { key: "PAYMENT_REVIEW", label: "Paiement à vérifier" },
  { key: "CONFIRMED", label: "Confirmée" },
] as const;
const STATUS_LABEL: Record<AdminBooking["status"], string> = {
  REQUESTED: "En attente",
  PAYMENT_PENDING: "Paiement en attente",
  PAYMENT_REVIEW: "Paiement en vérification",
  CONFIRMED: "Confirmée",
  CANCELLED: "Annulée",
};

/**
 * The booking window, used by the bookings list and the calendar:
 * read a booking, move it along its status, edit it, or create one received elsewhere.
 */
export function BookingDialog(props: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  // id of the room being edited (a reservation of several rooms is edited room by room); "new" when creating
  const [editId, setEditId] = useState<string | null>(props.mode === "create" ? "new" : null);
  const editing = editId !== null;
  const setEditing = (on: boolean) => setEditId(on ? (props.booking?.id ?? "new") : null);
  const { onClose } = props;

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const html = document.documentElement;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = "";
    };
  }, []);

  const b = props.booking;
  const title = props.mode === "create" ? "Nouvelle réservation" : editing ? "Modifier la réservation" : b!.guest;

  return (
    <dialog
      ref={ref}
      className="bk"
      aria-labelledby="bk-title"
      onClose={onClose}
      onCancel={(e) => {
        // Escape while editing goes back to the details first
        if (editing && props.mode === "view") {
          e.preventDefault();
          setEditing(false);
        }
      }}
      onClick={(e) => {
        if (e.target === ref.current && !editing) ref.current?.close();
      }}
    >
      <div className="bk-sheet">
        <header className="bk-head">
          <div className="bk-head-t">
            <p className="adm-eyebrow">
              {b ? (
                <>
                  Réservation · réf {b.ref} · <ChannelLogo source={b.source} size={13} withLabel />
                </>
              ) : (
                "Booking.com, Airbnb, WhatsApp, téléphone, sur place"
              )}
            </p>
            <h2 id="bk-title">{title}</h2>
          </div>
          {b && !editing && <span className={cn("bk-status", `is-${b.status.toLowerCase()}`)}>{STATUS_LABEL[b.status]}</span>}
          <button type="button" className="adm-iconbtn" aria-label="Fermer la fenêtre" onClick={() => ref.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </header>

        {editing ? (
          <StayForm
            key={editId ?? "new"}
            booking={b ? (b.members?.find((m) => m.id === editId) ?? b) : undefined}
            inGroup={!!b?.members}
            preset={props.mode === "create" ? props.preset : undefined}
            rooms={props.rooms}
            depositRate={props.depositRate}
            today={props.today}
            onCancel={() => (props.mode === "create" ? ref.current?.close() : setEditing(false))}
            onSaved={() => {
              props.onChanged();
              if (props.mode === "create") ref.current?.close();
              else setEditing(false);
            }}
          />
        ) : (
          <Details booking={b!} rooms={props.rooms} onEdit={(id) => setEditId(id ?? b!.id)} onChanged={props.onChanged} onGone={() => ref.current?.close()} today={props.today} />
        )}
      </div>
    </dialog>
  );
}

/* ───────────────────────── details ───────────────────────── */

function Details({ booking: b, rooms, onEdit, onChanged, onGone, today }: { booking: AdminBooking; rooms: DialogRoom[]; onEdit: (id?: string) => void; onChanged: () => void; onGone: () => void; today: string }) {
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const room = rooms.find((r) => r.id === b.roomId);
  const members = b.members ?? null;
  const roomName = (id: string) => rooms.find((r) => r.id === id)?.name ?? "Chambre retirée";
  const cancelled = b.status === "CANCELLED";
  const editable = !cancelled && b.checkOut > today;
  const wa = b.phone.replace(/\D/g, "");
  const stepIndex = STEPS.findIndex((s) => s.key === b.status);

  const rows = useBookingRows();
  const act = async (status: "PAYMENT_PENDING" | "PAYMENT_REVIEW" | "CONFIRMED" | "CANCELLED", only?: AdminBooking) => {
    if (
      status === "CANCELLED" &&
      !(await confirmDialog(
        only
          ? {
              title: `Retirer ${roomName(only.roomId)} de la réservation ?`,
              body: `${b.email ? "Le client reçoit un e-mail pour cette chambre. " : ""}Ses nuits redeviennent libres, les autres chambres restent réservées.`,
              confirm: "Retirer la chambre",
              danger: true,
            }
          : {
              title: `Annuler la réservation de ${b.guest} ?`,
              body: `${b.email ? "Le client reçoit un e-mail. " : ""}${members ? `Les ${members.length} chambres sont annulées, leurs nuits` : "Les nuits"} redeviennent libres.`,
              confirm: "Annuler la réservation",
              danger: true,
            },
      ))
    )
      return;
    setBusy(only ? `${status}:${only.id}` : status);
    start(async () => {
      const r = await setStatusFromCalendar(only?.id ?? b.id, status, !!only);
      toast(r.ok ? "success" : "error", r.ok ? r.message : r.error);
      setBusy(null);
      if (r.ok) onChanged();
    });
  };
  const remove = async () => {
    if (!(await confirmDialog({ title: `Supprimer définitivement la réservation de ${b.guest} ?`, body: "Cette action est irréversible.", confirm: "Supprimer", danger: true }))) return;
    // in the bookings list: the window closes and the row goes at once; it comes back with an error if the server refuses
    if (rows) {
      onGone();
      rows.remove([b.id]);
      return;
    }
    setBusy("DELETE");
    start(async () => {
      const r = await deleteCancelledBooking(b.id);
      toast(r.ok ? "success" : "error", r.ok ? r.message : r.error);
      setBusy(null);
      if (r.ok) {
        onChanged();
        onGone();
      }
    });
  };
  const spin = (key: string) => busy === key && <Loader2 className="adm-spin" aria-hidden="true" />;

  // the one next step for this status
  const next =
    b.status === "REQUESTED" ? { status: "PAYMENT_PENDING" as const, label: "Demander l’acompte" }
    : b.status === "PAYMENT_PENDING" ? { status: "PAYMENT_REVIEW" as const, label: "Paiement reçu, à vérifier" }
    : b.status === "PAYMENT_REVIEW" ? { status: "CONFIRMED" as const, label: "Confirmer le paiement" }
    : null;

  return (
    <>
      <div className="bk-body">
        <dl className="bk-stay">
          {members ? (
            <div className="bk-rooms">
              <dt>{members.length} chambres</dt>
              {members.map((m) => (
                <dd key={m.id}>
                  <span>
                    {roomName(m.roomId)}
                    <span className="bk-sub">
                      {" "}
                      · {m.guests} pers. · <span className="adm-num">{money(m.total, m.currency)}</span>
                    </span>
                  </span>
                  {editable && (
                    <span className="bk-room-acts">
                      <button type="button" className="bk-link" disabled={pending} onClick={() => onEdit(m.id)}>
                        <Pencil aria-hidden="true" size={14} /> Modifier
                      </button>
                      <button type="button" className="bk-link" disabled={pending} onClick={() => act("CANCELLED", m)}>
                        {spin(`CANCELLED:${m.id}`)} Retirer
                      </button>
                    </span>
                  )}
                </dd>
              ))}
              <dd className="bk-sub">
                {b.guests} personne{b.guests > 1 ? "s" : ""} en tout
              </dd>
            </div>
          ) : (
            <div>
              <dt>Chambre</dt>
              <dd>{room?.name ?? "Chambre retirée"}</dd>
              <dd className="bk-sub">
                {b.guests} personne{b.guests > 1 ? "s" : ""}
              </dd>
            </div>
          )}
          <div>
            <dt>Arrivée</dt>
            <dd className="adm-num">{longDay(b.checkIn)}</dd>
            <dd className="bk-sub">
              {b.nights} nuit{b.nights > 1 ? "s" : ""}
            </dd>
          </div>
          <div>
            <dt>Départ</dt>
            <dd className="adm-num">{longDay(b.checkOut)}</dd>
          </div>
          <div>
            <dt>Montant</dt>
            <dd className="adm-num bk-total">{money(b.total, b.currency)}</dd>
            <dd className="bk-sub adm-num">acompte {money(b.deposit, b.currency)}</dd>
          </div>
        </dl>

        {!cancelled && (
          <section className="bk-flow" aria-label="Avancement">
            <ol>
              {STEPS.map((s, i) => (
                <li key={s.key} className={cn(i < stepIndex && "is-done", i === stepIndex && "is-now")} aria-current={i === stepIndex ? "step" : undefined}>
                  <span className="bk-flow-dot">{i < stepIndex || (i === stepIndex && s.key === "CONFIRMED") ? <Check aria-hidden="true" /> : i + 1}</span>
                  {s.label}
                </li>
              ))}
            </ol>
            {next && (
              <div className="bk-flow-act">
                <button type="button" disabled={pending} onClick={() => act(next.status)} className="adm-btn adm-btn--primary">
                  {spin(next.status)}
                  {next.label}
                </button>
                {b.status === "PAYMENT_REVIEW" ? (
                  <button type="button" disabled={pending} onClick={() => act("PAYMENT_PENDING")} className="adm-btn">
                    {spin("PAYMENT_PENDING")}
                    Pas encore reçu
                  </button>
                ) : (
                  <button type="button" disabled={pending} onClick={() => act("CONFIRMED")} className="adm-btn">
                    {spin("CONFIRMED")}
                    Confirmer directement
                  </button>
                )}
              </div>
            )}
            {b.status === "PAYMENT_PENDING" && b.source === "direct" && b.email && (
              <button type="button" disabled={pending} onClick={() => act("PAYMENT_PENDING")} className="bk-link">
                Renvoyer l’e-mail d’acompte
              </button>
            )}
            {b.source === "direct" && (b.status === "PAYMENT_REVIEW" || b.status === "CONFIRMED") && (
              <a className="bk-link" href={`/api/admin/bookings/${b.id}/proof`} target="_blank" rel="noreferrer">
                <FileText aria-hidden="true" size={15} strokeWidth={1.5} /> Voir la preuve de paiement
              </a>
            )}
            {b.source === "direct" && (
              <button
                type="button"
                className="bk-link"
                onClick={async () => {
                  const url = await guestBookingLink(b.id);
                  if (!url) return toast("error", "Lien introuvable.");
                  await navigator.clipboard.writeText(url).then(
                    () => toast("success", "Lien client copié : collez-le dans WhatsApp."),
                    () => window.prompt("Lien de la page client :", url),
                  );
                }}
              >
                <Link2 aria-hidden="true" size={15} strokeWidth={1.5} /> Copier le lien de la page client
              </button>
            )}
            {b.status === "PAYMENT_PENDING" && b.source !== "direct" && <p className="bk-hint">Canal externe : l’acompte passe par {sourceLabel(b.source)}, aucun e-mail automatique.</p>}
          </section>
        )}

        <section className="bk-guest" aria-label="Client">
          <h3>Client</h3>
          <ul className="bk-contact">
            {b.phone && (
              <li>
                <a href={`tel:${b.phone.replace(/[^+\d]/g, "")}`}>
                  <Phone aria-hidden="true" />
                  <span className="adm-num">{b.phone}</span>
                </a>
                {wa && (
                  <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="bk-wa">
                    <MessageCircle aria-hidden="true" /> WhatsApp
                  </a>
                )}
              </li>
            )}
            {b.email && (
              <li>
                <a href={`mailto:${b.email}`}>
                  <Mail aria-hidden="true" />
                  <span>{b.email}</span>
                </a>
              </li>
            )}
            {!b.phone && !b.email && <li className="bk-hint">Aucun contact enregistré.</li>}
          </ul>
          {b.notes && <p className="bk-notes">{b.notes}</p>}
        </section>
      </div>

      <footer className="bk-foot">
        {cancelled ? (
          <button type="button" disabled={pending} onClick={remove} className="adm-btn adm-btn--danger">
            {spin("DELETE") || <Trash2 aria-hidden="true" />} Supprimer définitivement
          </button>
        ) : (
          <button type="button" disabled={pending} onClick={() => act("CANCELLED")} className="adm-btn adm-btn--danger">
            {spin("CANCELLED")}
            Annuler la réservation
          </button>
        )}
        <span className="bk-foot-gap" />
        {editable && !members && (
          <button type="button" disabled={pending} onClick={() => onEdit()} className="adm-btn adm-btn--primary">
            <Pencil aria-hidden="true" /> Modifier
          </button>
        )}
      </footer>
    </>
  );
}

/* ───────────────────────── create / edit ───────────────────────── */

type FormState = {
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  total: string;
  notes: string;
  source: string;
  status: string;
};

function StayForm({
  booking,
  inGroup,
  preset,
  rooms,
  depositRate,
  today,
  onCancel,
  onSaved,
}: {
  booking?: AdminBooking;
  /** this room is one of several booked together */
  inGroup?: boolean;
  preset?: Partial<Pick<AdminBooking, "roomId" | "checkIn" | "checkOut">>;
  rooms: DialogRoom[];
  depositRate: number;
  today: string;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const isNew = !booking;
  const [f, setF] = useState<FormState>(() => {
    const checkIn = booking?.checkIn ?? preset?.checkIn ?? today;
    return {
      roomId: booking?.roomId ?? preset?.roomId ?? rooms[0]?.id ?? "",
      checkIn,
      checkOut: booking?.checkOut ?? preset?.checkOut ?? nextIso(checkIn, 2),
      guests: booking?.guests ?? 2,
      guestName: booking?.guest ?? "",
      guestEmail: booking?.email ?? "",
      guestPhone: booking?.phone ?? "",
      total: booking ? String(booking.total) : "",
      notes: booking?.notes ?? "",
      source: booking?.source ?? "booking",
      status: "CONFIRMED",
    };
  });
  // a new booking follows the site price until the amount is typed by hand
  const [autoTotal, setAutoTotal] = useState(isNew);
  // a new reservation can hold several rooms for the same guest and dates
  const [extra, setExtra] = useState<{ roomId: string; guests: number; total: string }[]>([]);
  const usedRooms = new Set([f.roomId, ...extra.map((x) => x.roomId)]);
  const addRoom = () => {
    const free = rooms.find((r) => !usedRooms.has(r.id));
    if (free) setExtra((x) => [...x, { roomId: free.id, guests: Math.min(2, free.maxAdults), total: "" }]);
  };
  const setLine = (i: number, patch: Partial<{ roomId: string; guests: number; total: string }>) => setExtra((x) => x.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const [quote, setQuote] = useState<{ total: number; key: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [quoting, startQuote] = useTransition();
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));

  const nights = nightsOf(f.checkIn, f.checkOut);
  const room = rooms.find((r) => r.id === f.roomId);
  const currency = booking?.currency ?? room?.currency ?? "EUR";
  const stayKey = `${f.roomId}|${f.checkIn}|${f.checkOut}|${f.guests}`;
  const stayChanged = !!booking && stayKey !== `${booking.roomId}|${booking.checkIn}|${booking.checkOut}|${booking.guests}`;
  const totalNum = f.total.trim() === "" ? null : Number(f.total.replace(",", "."));
  const deposit = totalNum != null && Number.isFinite(totalNum) ? Math.round(totalNum * depositRate * 100) / 100 : null;

  const runQuote = (apply: boolean) =>
    startQuote(async () => {
      const r = await quoteStay(f.roomId, f.checkIn, f.checkOut, f.guests);
      if (!r.ok) return setError(r.error);
      setError(null);
      setQuote({ total: r.total, key: stayKey });
      if (apply) set("total", String(r.total));
    });

  // new booking: price the stay as it is typed
  useEffect(() => {
    if (!autoTotal || nights < 1 || !f.roomId) return;
    const t = window.setTimeout(() => runQuote(true), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stayKey, autoTotal]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (nights < 1) return setError("Le départ doit être après l’arrivée.");
    if (f.guestName.trim().length < 2) return setError("Indiquez le nom du client.");
    if (totalNum != null && !Number.isFinite(totalNum)) return setError("Montant invalide.");
    const extraRooms = extra.map((l) => ({ roomId: l.roomId, guests: l.guests, total: l.total.trim() === "" ? null : Number(l.total.replace(",", ".")) }));
    if (extraRooms.some((l) => l.total != null && !Number.isFinite(l.total))) return setError("Montant invalide.");
    startSave(async () => {
      const base = { roomId: f.roomId, checkIn: f.checkIn, checkOut: f.checkOut, guests: f.guests, guestName: f.guestName, guestEmail: f.guestEmail, guestPhone: f.guestPhone, notes: f.notes };
      const r = booking
        ? await updateBookingDetails({ id: booking.id, ...base, total: totalNum ?? booking.total })
        : await createBooking({ ...base, total: totalNum, source: f.source, status: f.status, extraRooms });
      if (!r.ok) return setError(r.error);
      toast("success", r.message);
      onSaved();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="bk-form">
      <div className="bk-body bk-grid">
        <div className="bk-fields">
          <fieldset className="bk-fs">
            <legend>Séjour</legend>
            <label className="bk-field">
              <span>Chambre</span>
              <select aria-label="Chambre" value={f.roomId} onChange={(e) => set("roomId", e.target.value)}>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · {r.maxAdults} pers. max
                  </option>
                ))}
              </select>
            </label>
            <div className="bk-dates">
              <label className="bk-field">
                <span>Arrivée</span>
                <input
                  type="date"
                  required
                  min={isNew ? today : undefined}
                  value={f.checkIn}
                  onChange={(e) => {
                    const v = e.target.value;
                    setF((s) => ({ ...s, checkIn: v, checkOut: s.checkOut <= v ? nextIso(v) : s.checkOut }));
                  }}
                />
              </label>
              <span className="bk-dates-n adm-num" aria-live="polite">
                {nights > 0 ? `${nights} nuit${nights > 1 ? "s" : ""}` : "—"}
              </span>
              <label className="bk-field">
                <span>Départ</span>
                <input type="date" required min={f.checkIn ? nextIso(f.checkIn) : undefined} value={f.checkOut} onChange={(e) => set("checkOut", e.target.value)} />
              </label>
            </div>
            <div className="bk-field">
              <span id="bk-guests-l">Personnes</span>
              <div className="bk-stepper" role="group" aria-labelledby="bk-guests-l">
                <button type="button" aria-label="Une personne de moins" disabled={f.guests <= 1} onClick={() => set("guests", f.guests - 1)}>
                  <Minus aria-hidden="true" />
                </button>
                <output className="adm-num">{f.guests}</output>
                <button type="button" aria-label="Une personne de plus" disabled={f.guests >= 12} onClick={() => set("guests", f.guests + 1)}>
                  <Plus aria-hidden="true" />
                </button>
                {room && f.guests > room.maxAdults && <span className="bk-warn">Au-delà de la capacité ({room.maxAdults})</span>}
              </div>
            </div>
            {isNew &&
              extra.map((l, i) => {
                const r = rooms.find((x) => x.id === l.roomId);
                return (
                  <div key={i} className="bk-extra">
                    <label className="bk-field">
                      <span>Chambre {i + 2}</span>
                      <select aria-label={`Chambre ${i + 2}`} value={l.roomId} onChange={(e) => setLine(i, { roomId: e.target.value })}>
                        {rooms
                          .filter((x) => x.id === l.roomId || !usedRooms.has(x.id))
                          .map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.name} · {x.maxAdults} pers. max
                            </option>
                          ))}
                      </select>
                    </label>
                    <label className="bk-field">
                      <span>Personnes</span>
                      <select aria-label={`Personnes, chambre ${i + 2}`} value={l.guests} onChange={(e) => setLine(i, { guests: Number(e.target.value) })}>
                        {Array.from({ length: Math.max(r?.maxAdults ?? 2, l.guests) }, (_, n) => n + 1).map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="bk-field">
                      <span>Montant · {r?.currency === "EUR" || !r ? "€" : r.currency}</span>
                      <input inputMode="decimal" value={l.total} placeholder="prix du site" onChange={(e) => setLine(i, { total: e.target.value })} />
                    </label>
                    <button type="button" className="adm-iconbtn" aria-label={`Retirer la chambre ${i + 2}`} onClick={() => setExtra((x) => x.filter((_, j) => j !== i))}>
                      <X aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            {isNew && extra.length < rooms.length - 1 && (
              <button type="button" className="bk-link" onClick={addRoom}>
                <Plus aria-hidden="true" size={15} /> Ajouter une chambre au même client
              </button>
            )}
          </fieldset>

          {isNew && (
            <fieldset className="bk-fs">
              <legend>Canal</legend>
              <div className="bk-chips">
                {BOOKING_SOURCES.filter((s) => s.key !== "direct").map((s) => (
                  <label key={s.key} className={cn("bk-chip", f.source === s.key && "is-on")}>
                    <input type="radio" name="source" value={s.key} checked={f.source === s.key} onChange={() => set("source", s.key)} />
                    <ChannelLogo source={s.key} size={15} withLabel />
                  </label>
                ))}
              </div>
              <label className="bk-field">
                <span>Statut</span>
                <select aria-label="Statut" value={f.status} onChange={(e) => set("status", e.target.value)}>
                  <option value="CONFIRMED">Confirmée</option>
                  <option value="REQUESTED">En attente</option>
                  <option value="PAYMENT_PENDING">Paiement en attente</option>
                  <option value="PAYMENT_REVIEW">Paiement en vérification</option>
                </select>
              </label>
            </fieldset>
          )}

          <fieldset className="bk-fs">
            <legend>Client</legend>
            <label className="bk-field">
              <span>Nom</span>
              <input required autoComplete="off" value={f.guestName} onChange={(e) => set("guestName", e.target.value)} aria-invalid={error === "Indiquez le nom du client." || undefined} />
            </label>
            <div className="bk-two">
              <label className="bk-field">
                <span>Téléphone / WhatsApp</span>
                <input type="tel" autoComplete="off" value={f.guestPhone} onChange={(e) => set("guestPhone", e.target.value)} />
              </label>
              <label className="bk-field">
                <span>
                  E-mail <em>facultatif</em>
                </span>
                <input type="email" autoComplete="off" value={f.guestEmail} onChange={(e) => set("guestEmail", e.target.value)} />
              </label>
            </div>
            <label className="bk-field">
              <span>
                Note <em>facultatif</em>
              </span>
              <textarea rows={2} value={f.notes} placeholder={isNew ? "Référence Booking / Airbnb, demandes du client…" : undefined} onChange={(e) => set("notes", e.target.value)} />
            </label>
          </fieldset>
        </div>

        <aside className="bk-sum" aria-label="Récapitulatif">
          <p className="bk-sum-h">Récapitulatif</p>
          <p className="bk-sum-room">{[room?.name ?? "—", ...extra.map((l) => rooms.find((x) => x.id === l.roomId)?.name ?? "—")].join(" + ")}</p>
          <p className="bk-sub adm-num">{nights > 0 ? `${longDay(f.checkIn)} → ${longDay(f.checkOut)}` : "Choisissez les dates"}</p>
          <label className="bk-field bk-sum-total">
            <span>{extra.length ? `Montant · ${room?.name ?? "chambre 1"}` : "Montant total"} · {currency === "EUR" ? "€" : currency}</span>
            <input
              inputMode="decimal"
              value={f.total}
              placeholder={quoting ? "Calcul…" : "auto"}
              onChange={(e) => {
                setAutoTotal(false);
                set("total", e.target.value);
              }}
            />
          </label>
          <button type="button" className="bk-link" onClick={() => (setAutoTotal(isNew), runQuote(true))} disabled={quoting || nights < 1}>
            {quoting ? <Loader2 className="adm-spin" aria-hidden="true" /> : <Calculator aria-hidden="true" />} Prix du site pour ce séjour
          </button>
          {quote && quote.key === stayKey && totalNum != null && Math.abs(quote.total - totalNum) > 0.009 && (
            <p className="bk-hint adm-num">Prix du site : {money(quote.total, currency)}</p>
          )}
          {stayChanged && !quote && <p className="bk-warn">Le séjour a changé : vérifiez le montant.</p>}
          <dl className="bk-sum-dl">
            <div>
              <dt>Nuits</dt>
              <dd className="adm-num">{nights > 0 ? nights : "—"}</dd>
            </div>
            <div>
              <dt>Acompte ({Math.round(depositRate * 100)} %)</dt>
              <dd className="adm-num">{deposit != null ? money(deposit, currency) : "—"}</dd>
            </div>
          </dl>
          <p className="bk-hint">{isNew ? "Les nuits sont bloquées dès l’enregistrement. Aucun e-mail n’est envoyé." : "Le client n’est pas prévenu de ces changements."}</p>
          {inGroup && <p className="bk-hint">Seule cette chambre change. Si vous changez ses dates, elle devient une réservation à part.</p>}
        </aside>
      </div>

      {error && (
        <p role="alert" className="bk-error">
          {error}
        </p>
      )}
      <footer className="bk-foot">
        <span className="bk-foot-gap" />
        <button type="button" disabled={saving} onClick={onCancel} className="adm-btn">
          {isNew ? "Annuler" : "Retour"}
        </button>
        <button type="submit" disabled={saving || nights < 1} className="adm-btn adm-btn--primary">
          {saving && <Loader2 className="adm-spin" aria-hidden="true" />}
          {isNew ? "Ajouter la réservation" : "Enregistrer"}
        </button>
      </footer>
    </form>
  );
}
