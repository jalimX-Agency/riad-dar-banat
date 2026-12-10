"use client";

import { useState } from "react";
import { PencilLine, X } from "lucide-react";
import type { CalBlock, CalBooking, CalendarData } from "@/lib/admin/control-calendar";
import { cn } from "@/lib/cn";
import { STATUS, isWeekend, nf, shortDay, weekday, type Selection } from "./shared";

/**
 * Phone view: one room at a time, one line per night (booking or closure, price, minimum stay).
 * Tap a night, then another, then "Modifier" opens the same drawer as on the desktop.
 */
export function MobileAgenda({
  data,
  today,
  onEdit,
  onBooking,
  onBlock,
}: {
  data: CalendarData;
  today: string;
  onEdit: (s: Selection) => void;
  onBooking: (b: CalBooking) => void;
  onBlock: (b: CalBlock) => void;
}) {
  const [roomId, setRoomId] = useState(data.rooms[0]?.id ?? "");
  const [sel, setSel] = useState<{ from: number; to: number } | null>(null);
  const room = data.rooms.find((r) => r.id === roomId) ?? data.rooms[0];
  if (!room) return null;
  const nights = data.nights[room.id] ?? [];
  const bookings = data.bookings.filter((b) => b.roomId === room.id);
  const blocks = data.blocks.filter((k) => k.roomId === room.id || k.roomId === null);
  const tap = (d: number) => setSel((cur) => (!cur || cur.from !== cur.to ? { from: d, to: d } : { from: Math.min(cur.from, d), to: Math.max(cur.from, d) }));
  const count = sel ? sel.to - sel.from + 1 : 0;
  const sym = room.currency === "EUR" ? "€" : room.currency;

  return (
    <div className="cc-mobile">
      <div className="cc-mobile-rooms">
        {data.rooms.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => {
              setRoomId(r.id);
              setSel(null);
            }}
            aria-pressed={r.id === room.id}
            className={cn("cc-chip", r.id === room.id && "is-on")}
          >
            {r.name}
          </button>
        ))}
      </div>

      <ul className="cc-agenda">
        {data.days.map((iso, d) => {
          const night = nights[d];
          const b = bookings.find((x) => x.checkIn <= iso && x.checkOut > iso);
          const k = b ? undefined : blocks.find((x) => x.start <= iso && x.end > iso);
          const selected = sel && d >= sel.from && d <= sel.to;
          const dt = new Date(`${iso}T00:00:00Z`);
          return (
            <li key={iso}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => tap(d)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && tap(d)}
                className={cn("cc-agenda-row", isWeekend(iso) && "is-weekend", selected && "is-selected")}
              >
                <div className={cn("cc-agenda-date", iso === today && "is-today")}>
                  <span>{weekday(iso)}</span>
                  <strong>{dt.getUTCDate()}</strong>
                  {(dt.getUTCDate() === 1 || d === 0) && <span>{new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" }).format(dt)}</span>}
                </div>
                <div className="cc-agenda-main">
                  {b ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onBooking(b);
                      }}
                      className={cn("cc-bar", STATUS[b.status].cls, b.checkIn !== iso && d !== 0 && "is-cont")}
                    >
                      <span className="cc-bar-name">{b.checkIn === iso || d === 0 ? b.guest : `↳ ${b.guest}`}</span>
                      <span className="cc-bar-meta">
                        {b.checkIn === iso || d === 0 ? `${b.nights} n. · ` : ""}départ {shortDay(b.checkOut)}
                      </span>
                    </button>
                  ) : k ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onBlock(k);
                      }}
                      className="cc-bar is-block"
                    >
                      <span className="cc-bar-name">{k.roomId === null ? "Maison fermée" : k.reason || "Fermée"}</span>
                    </button>
                  ) : (
                    <span className="cc-free">Libre{night && night.minNights > 1 ? ` · min ${night.minNights} n.` : ""}</span>
                  )}
                </div>
                <span className={cn("cc-agenda-price", night?.custom && "is-custom")}>
                  {night ? `${nf.format(night.price)} ${sym}` : "–"}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {!sel && <p className="adm-muted cc-center">Touchez une nuit, puis une autre pour choisir plusieurs nuits.</p>}
      {sel && (
        <div className="cc-selbar">
          <button type="button" onClick={() => setSel(null)} className="adm-iconbtn" aria-label="Annuler la sélection">
            <X aria-hidden="true" />
          </button>
          <span>
            {room.name} · {count} nuit{count > 1 ? "s" : ""}
          </span>
          <button type="button" onClick={() => onEdit({ roomIds: [room.id], from: data.days[sel.from], to: data.days[sel.to] })} className="adm-btn adm-btn--primary">
            <PencilLine aria-hidden="true" /> Modifier
          </button>
        </div>
      )}
    </div>
  );
}
