"use client";

import { useMemo, useState, useTransition } from "react";
import { Loader2, X } from "lucide-react";
import { applyChanges } from "@/app/admin/(protected)/calendar/actions";
import type { CalNight, CalRoom } from "@/lib/admin/control-calendar";
import { cn } from "@/lib/cn";
import { toast } from "@/components/admin/Toaster";
import type { Selection } from "./shared";

const WEEKDAYS = [
  { n: 1, label: "L" },
  { n: 2, label: "M" },
  { n: 3, label: "M" },
  { n: 4, label: "J" },
  { n: 5, label: "V" },
  { n: 6, label: "S" },
  { n: 0, label: "D" },
];
type Avail = "keep" | "open" | "close";

/** Side panel (bottom sheet on phones): price, minimum stay and availability for the selected nights. */
export function ActionDrawer({
  selection,
  rooms,
  nights,
  today,
  onClose,
  onDone,
}: {
  selection: Selection;
  rooms: CalRoom[];
  nights: Record<string, CalNight[]>;
  today: string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [roomIds, setRoomIds] = useState<string[]>(selection.roomIds);
  const [from, setFrom] = useState(selection.from < today ? today : selection.from);
  const [to, setTo] = useState(selection.to < today ? today : selection.to);
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [price, setPrice] = useState("");
  const [resetPrice, setResetPrice] = useState(false);
  const [minStay, setMinStay] = useState("");
  const [availability, setAvailability] = useState<Avail>("keep");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();

  const current = useMemo(() => (roomIds.length === 1 && from === to ? (nights[roomIds[0]]?.find((n) => n.date === from) ?? null) : null), [roomIds, from, to, nights]);
  const currency = rooms.find((r) => r.id === roomIds[0])?.currency ?? "EUR";
  const sym = currency === "EUR" ? "€" : currency;
  const toggleRoom = (id: string) => setRoomIds((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));
  const toggleDay = (n: number) => setWeekdays((w) => (w.includes(n) ? w.filter((x) => x !== n) : [...w, n]));
  const num = (s: string) => (s.trim() === "" ? undefined : Number(s.replace(",", ".")));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!roomIds.length) return toast("error", "Choisissez au moins une chambre.");
    start(async () => {
      const r = await applyChanges({
        rooms: roomIds,
        from,
        to,
        weekdays,
        price: resetPrice ? null : num(price),
        minStay: num(minStay),
        availability,
        note,
      });
      if (r.ok) onDone(r.message);
      else toast("error", r.error);
    });
  }

  return (
    <>
      <button type="button" aria-label="Fermer" onClick={onClose} className="cc-scrim" />
      <aside role="dialog" aria-label="Modifier les nuits sélectionnées" className="cc-drawer">
        <form onSubmit={submit} className="cc-drawer-form">
          <div className="cc-drawer-head">
            <div>
              <p className="adm-eyebrow">Nuits sélectionnées</p>
              <h2>Modifier</h2>
            </div>
            <button type="button" onClick={onClose} className="adm-iconbtn" aria-label="Fermer">
              <X aria-hidden="true" />
            </button>
          </div>

          <fieldset className="cc-fs">
            <legend>Chambres</legend>
            <div className="cc-chips">
              {rooms.map((r) => (
                <button key={r.id} type="button" onClick={() => toggleRoom(r.id)} aria-pressed={roomIds.includes(r.id)} className={cn("cc-chip", roomIds.includes(r.id) && "is-on")}>
                  {r.name}
                </button>
              ))}
              <button type="button" onClick={() => setRoomIds(roomIds.length === rooms.length ? [] : rooms.map((r) => r.id))} className="cc-linkbtn">
                {roomIds.length === rooms.length ? "Aucune" : "Toutes"}
              </button>
            </div>
          </fieldset>

          <div className="cc-two">
            <label className="cc-label">
              Première nuit
              <input type="date" required min={today} value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="cc-label">
              Dernière nuit
              <input type="date" required min={from} value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>

          <fieldset className="cc-fs">
            <legend>Jours concernés {weekdays.length ? "" : <span className="adm-muted">(tous)</span>}</legend>
            <div className="cc-chips">
              {WEEKDAYS.map((w) => (
                <button key={w.n} type="button" onClick={() => toggleDay(w.n)} aria-pressed={weekdays.includes(w.n)} className={cn("cc-day", weekdays.includes(w.n) && "is-on")}>
                  {w.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="cc-box">
            <legend>Prix et séjour</legend>
            <label className="cc-label">
              Prix par nuit, 2 personnes · {sym}
              <input
                inputMode="decimal"
                value={price}
                disabled={resetPrice}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={current ? String(current.price) : "inchangé"}
              />
            </label>
            <label className="cc-check">
              <input type="checkbox" checked={resetPrice} onChange={(e) => setResetPrice(e.target.checked)} />
              Revenir au prix de base de la chambre
            </label>
            <label className="cc-label">
              Séjour minimum (nuits)
              <input inputMode="numeric" value={minStay} onChange={(e) => setMinStay(e.target.value)} placeholder={current ? String(current.minNights) : "inchangé"} />
            </label>
          </fieldset>

          <fieldset className="cc-box">
            <legend>Disponibilité sur le site</legend>
            <div className="cc-seg" role="radiogroup">
              {(
                [
                  ["keep", "Inchangée"],
                  ["close", "Fermer"],
                  ["open", "Rouvrir"],
                ] as [Avail, string][]
              ).map(([k, label]) => (
                <button key={k} type="button" role="radio" aria-checked={availability === k} onClick={() => setAvailability(k)} className={cn(availability === k && "is-on")}>
                  {label}
                </button>
              ))}
            </div>
            {availability === "close" && (
              <label className="cc-label">
                Motif (optionnel)
                <input value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} placeholder="ex. réservée sur Booking.com, travaux" />
              </label>
            )}
          </fieldset>

          <div className="cc-drawer-foot">
            <button type="submit" disabled={pending} className="adm-btn adm-btn--primary">
              {pending && <Loader2 className="adm-spin" aria-hidden="true" />}
              Appliquer
            </button>
            <button type="button" onClick={onClose} className="adm-btn">
              Annuler
            </button>
          </div>
          <p className="adm-muted">
            Le site applique le changement immédiatement. Booking.com, Airbnb et Expedia ne sont pas encore reliés : pensez à fermer les mêmes nuits sur ces plateformes.
          </p>
        </form>
      </aside>
    </>
  );
}
