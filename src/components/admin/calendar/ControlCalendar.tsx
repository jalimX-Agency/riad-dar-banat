"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Eye, EyeOff, Loader2, TriangleAlert } from "lucide-react";
import type { CalBlock, CalBooking, CalendarData, CalRoom } from "@/lib/admin/control-calendar";
import { applyChanges, reopenBlock } from "@/app/admin/(protected)/calendar/actions";
import { cn } from "@/lib/cn";
import { ChannelLogo } from "@/components/admin/ChannelLogo";
import { toast } from "@/components/admin/Toaster";
import { ActionDrawer } from "./ActionDrawer";
import { BookingDialog } from "@/components/admin/booking/BookingDialog";
import { findReservation, mergeGroups } from "@/components/admin/booking/group";
import { MobileAgenda } from "./MobileAgenda";
import { MIN_LIMITS, PRICE_LIMITS, STATUS, idx, isWeekend, money, nf, shortDay, weekday, type Selection } from "./shared";

type RowKey = "price" | "min";
type Editing = { roomId: string; d: number; k: RowKey };

/**
 * The control calendar: every booking and closure, the price and minimum stay of every night, for all rooms.
 * Click a price to edit it in place; drag across nights (and rooms) to change many at once.
 * Built from the beds24-channel-manager calendar rules, without a channel manager for now.
 */
export function ControlCalendar({ data, today, view, openBooking }: { data: CalendarData; today: string; view: number; openBooking?: string }) {
  const router = useRouter();
  const n = data.days.length;
  const [showMin, setShowMin] = useState(true);
  const [compact, setCompact] = useState(false);
  const [onlyRoom, setOnlyRoom] = useState("all");
  const [sel, setSel] = useState<{ a: { r: number; d: number }; b: { r: number; d: number } } | null>(null);
  const dragging = useRef(false);
  const pressKind = useRef<RowKey | "bookings">("bookings");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [pending, setPending] = useState<Record<string, number>>({});
  useEffect(() => setPending({}), [data]);
  const [hover, setHover] = useState<{ r: number; d: number } | null>(null);
  const [card, setCard] = useState<{ b: CalBooking; x: number; y: number } | null>(null);
  const [drawer, setDrawer] = useState<Selection | null>(null);
  const [panel, setPanel] = useState<string | null>(openBooking ?? null);
  const [blockMenu, setBlockMenu] = useState<CalBlock | null>(null);
  const [reopening, startReopen] = useTransition();

  // per-viewer preferences
  useEffect(() => {
    try {
      setShowMin(localStorage.getItem("dbn-cal-min") !== "0");
      setCompact(localStorage.getItem("dbn-cal-compact") === "1");
    } catch {}
  }, []);
  const persist = (key: string, v: boolean) => {
    try {
      localStorage.setItem(key, v ? "1" : "0");
    } catch {}
  };

  // the grid scrolls in its own box: dates and room names stay visible
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const updateEdges = useCallback(() => {
    const el = scroller.current;
    if (el) setEdges({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 });
  }, []);
  const slide = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    const col = (el.querySelector("[data-day]") as HTMLElement | null)?.offsetWidth ?? 90;
    el.scrollBy({ left: dir * col * 7, behavior: "smooth" });
  };
  const [boxHeight, setBoxHeight] = useState("calc(100dvh - 260px)");
  useEffect(() => {
    const fit = () => {
      const el = scroller.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      setBoxHeight(`calc(100dvh - ${Math.round(Math.min(top, window.innerHeight * 0.45))}px - 16px)`);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [data.ratesReady]);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollLeft = 0;
    updateEdges();
  }, [data.from, updateEdges]);
  // a plain wheel over the dates row scrolls sideways
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (!(e.target as HTMLElement).closest("[data-day]")) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const rooms = onlyRoom === "all" ? data.rooms : data.rooms.filter((r) => r.id === onlyRoom);
  const rows: RowKey[] = compact ? [] : showMin ? ["price", "min"] : ["price"];
  const rowsPerRoom = 1 + rows.length;
  const blocksOf = (roomId: string) => data.blocks.filter((k) => k.roomId === roomId || k.roomId === null);

  // nights sold or closed: dims prices and feeds the occupancy row
  const taken = useMemo(() => {
    const m = new Map<string, Set<number>>();
    for (const room of data.rooms) {
      const set = new Set<number>();
      const mark = (s: string, e: string) => {
        for (let i = Math.max(0, idx(data.from, s)); i < Math.min(n, idx(data.from, e)); i++) set.add(i);
      };
      data.bookings.filter((b) => b.roomId === room.id).forEach((b) => mark(b.checkIn, b.checkOut));
      blocksOf(room.id).forEach((k) => mark(k.start, k.end));
      m.set(room.id, set);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, n]);
  const confirmedCount = (d: number) => data.rooms.filter((rm) => data.bookings.some((b) => b.roomId === rm.id && b.status === "CONFIRMED" && idx(data.from, b.checkIn) <= d && idx(data.from, b.checkOut) > d)).length;

  // overlaps involving at least one stay
  const { clashes, clashPairs } = useMemo(() => {
    const out = new Set<string>();
    type Item = { id: string; roomId: string; s: string; e: string; label: string; booking?: CalBooking };
    const items: Item[] = [
      ...data.bookings.map((b) => ({ id: b.id, roomId: b.roomId, s: b.checkIn, e: b.checkOut, booking: b, label: `${b.guest} (${STATUS[b.status].label.toLowerCase()})` })),
      ...data.rooms.flatMap((r) => blocksOf(r.id).map((k) => ({ id: k.id, roomId: r.id, s: k.start, e: k.end, label: k.roomId === null ? "maison fermée" : `fermeture${k.reason ? ` · ${k.reason}` : ""}` }))),
    ];
    const pairs: { room: string; a: Item; b: Item; from: string; to: string }[] = [];
    for (let i = 0; i < items.length; i++)
      for (let j = i + 1; j < items.length; j++) {
        const x = items[i];
        const y = items[j];
        // two "En attente" requests on the same nights are normal; payment-blocked and confirmed stays conflict with anything
        const blocking = (s?: string) => s === "CONFIRMED" || s === "PAYMENT_PENDING" || s === "PAYMENT_REVIEW";
        const conflict = blocking(x.booking?.status) || blocking(y.booking?.status) || (x.booking && !y.booking) || (!x.booking && y.booking);
        if (x.roomId === y.roomId && x.s < y.e && y.s < x.e && (x.booking || y.booking) && conflict) {
          out.add(x.id).add(y.id);
          pairs.push({ room: data.rooms.find((r) => r.id === x.roomId)?.name ?? "", a: x, b: y, from: x.s > y.s ? x.s : y.s, to: x.e < y.e ? x.e : y.e });
        }
      }
    return { clashes: out, clashPairs: pairs };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // ── drag selection ──
  const finish = useCallback(() => {
    if (!dragging.current || !sel) return;
    dragging.current = false;
    if (sel.a.r === sel.b.r && sel.a.d === sel.b.d && pressKind.current !== "bookings") {
      const room = rooms[sel.a.r];
      setSel(null);
      if (room && data.days[sel.a.d] >= today) setEditing({ roomId: room.id, d: sel.a.d, k: pressKind.current });
      return;
    }
    const d0 = Math.min(sel.a.d, sel.b.d);
    const d1 = Math.max(sel.a.d, sel.b.d);
    setDrawer({ roomIds: rooms.slice(Math.min(sel.a.r, sel.b.r), Math.max(sel.a.r, sel.b.r) + 1).map((r) => r.id), from: data.days[d0], to: data.days[d1] });
  }, [sel, rooms, data.days, today]);
  useEffect(() => {
    window.addEventListener("pointerup", finish);
    return () => window.removeEventListener("pointerup", finish);
  }, [finish]);
  const inSel = (r: number, d: number) =>
    !!sel && r >= Math.min(sel.a.r, sel.b.r) && r <= Math.max(sel.a.r, sel.b.r) && d >= Math.min(sel.a.d, sel.b.d) && d <= Math.max(sel.a.d, sel.b.d);
  const cellHandlers = (r: number, d: number, kind: RowKey | "bookings" = "bookings") => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      (e.target as Element).releasePointerCapture?.(e.pointerId);
      dragging.current = true;
      pressKind.current = kind;
      (document.activeElement as HTMLElement | null)?.blur?.();
      setEditing(null);
      setSel({ a: { r, d }, b: { r, d } });
    },
    onPointerEnter: () => {
      setHover({ r, d });
      if (dragging.current) setSel((s) => (s ? { ...s, b: { r, d } } : s));
    },
  });

  // ── in-place editing ──
  const pkey = (roomId: string, d: number, k: RowKey) => `${roomId}|${d}|${k}`;
  const currentValue = (room: CalRoom, d: number, k: RowKey) => {
    const night = data.nights[room.id]?.[d];
    return night ? (k === "price" ? night.price : night.minNights) : null;
  };
  const saveCell = (room: CalRoom, ed: Editing, raw: string, next?: 1 | -1) => {
    const move = () => {
      const nd = ed.d + (next ?? 0);
      setEditing(next && nd >= 0 && nd < n && data.days[nd] >= today ? { ...ed, d: nd } : null);
    };
    const value = Number(raw.replace(",", "."));
    if (!raw.trim() || !Number.isFinite(value) || value === currentValue(room, ed.d, ed.k)) return move();
    const [lo, hi] = ed.k === "price" ? PRICE_LIMITS : MIN_LIMITS;
    if (value < lo || value > hi) return toast("error", `Valeur refusée : entre ${nf.format(lo)} et ${nf.format(hi)}.`);
    const key = pkey(room.id, ed.d, ed.k);
    setPending((p) => ({ ...p, [key]: value }));
    move();
    const iso = data.days[ed.d];
    applyChanges({ rooms: [room.id], from: iso, to: iso, ...(ed.k === "price" ? { price: value } : { minStay: Math.round(value) }) })
      .then((r) => {
        if (!r.ok) {
          setPending((p) => {
            const rest = { ...p };
            delete rest[key];
            return rest;
          });
          toast("error", r.error);
        }
        router.refresh();
      })
      .catch(() => toast("error", "Enregistrement impossible : vérifiez la connexion."));
  };

  const closeDrawer = () => {
    setDrawer(null);
    setSel(null);
  };
  const refreshWith = (text: string) => {
    toast("success", text);
    router.refresh();
  };

  // ── navigation ──
  const shift = (days: number) => {
    const d = new Date(`${data.from}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };
  const href = (start: string, v = view) => `/admin/calendar?start=${start}&view=${v}`;
  const fmtLong = (iso: string, year = false) =>
    new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
  const grid = { gridTemplateColumns: `minmax(132px, 168px) repeat(${n}, minmax(${view > 20 ? 78 : 100}px, 1fr))` };
  // a room of a reservation opens the whole reservation (every room booked together)
  const reservations = useMemo(() => mergeGroups(data.bookings), [data.bookings]);
  const panelBooking = panel ? findReservation(reservations, panel) : undefined;

  return (
    <div className="cc">
      <header className="cc-head">
        <div>
          <p className="adm-eyebrow">Calendrier · prix, séjours minimum, réservations</p>
          <h1 className="adm-h1">
            {fmtLong(data.from)} – {fmtLong(data.days[n - 1], true)}
          </h1>
        </div>
        <div className="cc-nav">
          {data.from > today ? (
            <Link href={href(shift(-view) < today ? today : shift(-view))} className="adm-iconbtn" aria-label="Période précédente">
              <ChevronLeft aria-hidden="true" />
            </Link>
          ) : (
            <span className="adm-iconbtn is-disabled" aria-hidden="true">
              <ChevronLeft />
            </span>
          )}
          <Link href={href(today)} className="adm-btn">
            Aujourd’hui
          </Link>
          <Link href={href(shift(view))} className="adm-iconbtn" aria-label="Période suivante">
            <ChevronRight aria-hidden="true" />
          </Link>
          <input type="date" min={today} aria-label="Aller à la date" className="cc-datejump" onChange={(e) => e.target.value && router.push(href(e.target.value))} />
          <div className="cc-seg cc-desktop">
            {[14, 31].map((v) => (
              <Link key={v} href={href(data.from, v)} className={cn(v === view && "is-on")}>
                {v} jours
              </Link>
            ))}
          </div>
        </div>
      </header>

      <div className="cc-tools cc-desktop">
        {/* ux-lint-disable-next-line select-without-label */}
        <select value={onlyRoom} onChange={(e) => setOnlyRoom(e.target.value)} aria-label="Chambre affichée">
          <option value="all">Toutes les chambres</option>
          {data.rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-pressed={compact}
          onClick={() =>
            setCompact((c) => {
              persist("dbn-cal-compact", !c);
              return !c;
            })
          }
          className={cn("cc-chip", compact && "is-on")}
        >
          {compact ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
          {compact ? "Afficher les prix" : "Réservations seulement"}
        </button>
        {!compact && (
          <label className="cc-check">
            <input
              type="checkbox"
              checked={showMin}
              onChange={() =>
                setShowMin((s) => {
                  persist("dbn-cal-min", !s);
                  return !s;
                })
              }
            />
            Séjour minimum
          </label>
        )}
        <span className="cc-tools-hint">Cliquez un prix pour le changer · glissez sur plusieurs nuits pour tout modifier</span>
      </div>

      {!data.ratesReady && (
        <p role="alert" className="adm-alert adm-alert--warn">
          <TriangleAlert aria-hidden="true" />
          Les prix par nuit et le séjour minimum s’activeront après la mise à jour de la base de données. En attendant, le calendrier affiche les prix de base et la fermeture des nuits fonctionne.
        </p>
      )}
      {clashPairs.length > 0 && (
        <div role="alert" className="adm-alert adm-alert--danger">
          <p>
            <TriangleAlert aria-hidden="true" />
            <strong>
              {clashPairs.length > 1 ? `${clashPairs.length} chevauchements` : "Un chevauchement"} sur les mêmes nuits
            </strong>
          </p>
          <ul>
            {clashPairs.slice(0, 8).map((c) => (
              <li key={`${c.a.id}-${c.b.id}`}>
                <b>{c.room}</b> · {shortDay(c.from)} → {shortDay(c.to)} :{" "}
                {[c.a, c.b].map((it, i) => (
                  <span key={it.id}>
                    {i === 1 && " et "}
                    {it.booking ? (
                      <button type="button" className="cc-inline-link" onClick={() => setPanel(it.booking!.id)}>
                        {it.label}
                      </button>
                    ) : (
                      it.label
                    )}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      )}

      <MobileAgenda data={data} today={today} onEdit={setDrawer} onBooking={(b) => setPanel(b.id)} onBlock={setBlockMenu} />

      <div className="cc-gridwrap cc-desktop">
        <div ref={scroller} onScroll={updateEdges} style={{ maxHeight: boxHeight }} className="cc-scroll">
          <div className="cc-grid" style={grid} onPointerLeave={() => setHover(null)}>
            <div className="cc-corner">Chambre</div>
            {data.days.map((iso, d) => (
              <div
                key={iso}
                data-day={iso}
                className={cn("cc-dayhead", isWeekend(iso) && "is-weekend", hover?.d === d && "is-hover", iso === today && "is-today")}
                style={{ gridColumn: d + 2 }}
              >
                <span>{weekday(iso)}</span>
                <strong>{new Date(`${iso}T00:00:00Z`).getUTCDate()}</strong>
              </div>
            ))}

            {rooms.map((room, r) => {
              const base = 2 + r * rowsPerRoom;
              const nights = data.nights[room.id] ?? [];
              const used = taken.get(room.id) ?? new Set<number>();
              const bookings = data.bookings.filter((b) => b.roomId === room.id);
              const blocks = blocksOf(room.id);
              const sym = room.currency === "EUR" ? "€" : room.currency;
              return (
                <div key={room.id} className="contents">
                  <div className={cn("cc-roomlabel", rows.length === 0 && "is-last", hover?.r === r && "is-hover")} style={{ gridRow: base, gridColumn: 1 }}>
                    <strong>{room.name}</strong>
                    <span>
                      {room.maxAdults} pers. · base {nf.format(room.basePrice)} {sym}
                    </span>
                  </div>
                  {rows.map((k, j) => (
                    <div key={k} className={cn("cc-rowlabel", j === rows.length - 1 && "is-last")} style={{ gridRow: base + 1 + j, gridColumn: 1 }}>
                      {k === "price" ? `Prix ${sym}` : "Séjour min."}
                    </div>
                  ))}

                  {data.days.map((iso, d) => (
                    <div
                      key={`bg-${iso}`}
                      {...cellHandlers(r, d)}
                      style={{ gridRow: base, gridColumn: d + 2 }}
                      className={cn("cc-cell cc-cell--bk", isWeekend(iso) && "is-weekend", inSel(r, d) && "is-sel", rows.length === 0 && "is-last")}
                    />
                  ))}
                  {blocks.map((k) => {
                    const s = Math.max(0, idx(data.from, k.start));
                    const e = Math.min(n, idx(data.from, k.end));
                    if (e <= s) return null;
                    return (
                      <button
                        key={k.id}
                        type="button"
                        onClick={() => setBlockMenu(k)}
                        style={{ gridRow: base, gridColumn: `${s + 2} / ${e + 2}` }}
                        className={cn("cc-bar is-block", clashes.has(k.id) && "is-clash")}
                        title={k.reason || "Fermée"}
                      >
                        <span className="cc-bar-name">{k.roomId === null ? "Maison fermée" : k.reason || "Fermée"}</span>
                      </button>
                    );
                  })}
                  {bookings.map((b) => {
                    const s = Math.max(0, idx(data.from, b.checkIn));
                    const e = Math.min(n, idx(data.from, b.checkOut));
                    if (e <= s) return null;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        style={{ gridRow: base, gridColumn: `${s + 2} / ${e + 2}` }}
                        className={cn("cc-bar", STATUS[b.status].cls, clashes.has(b.id) && "is-clash")}
                        onPointerEnter={(ev) => setCard({ b, x: ev.clientX, y: ev.clientY })}
                        onPointerMove={(ev) => setCard((c) => (c && c.b.id === b.id ? { ...c, x: ev.clientX, y: ev.clientY } : c))}
                        onPointerLeave={() => setCard(null)}
                        onClick={() => {
                          setCard(null);
                          setPanel(b.id);
                        }}
                      >
                        <span className="cc-bar-name">
                          {b.source !== "direct" && <ChannelLogo source={b.source} size={12} />}
                          {b.guest}
                        </span>
                        <span className="cc-bar-meta">
                          {b.nights} n. · {b.guests} pers. · → {shortDay(b.checkOut)}
                        </span>
                      </button>
                    );
                  })}

                  {rows.map((k, j) =>
                    data.days.map((iso, d) => {
                      const night = nights[d];
                      const waiting = pending[pkey(room.id, d, k)];
                      const past = iso < today;
                      const isEditing = editing?.roomId === room.id && editing.d === d && editing.k === k;
                      let text = "";
                      let tone = "";
                      if (k === "price") {
                        text = night ? nf.format(night.price) : "";
                        tone = night?.custom ? "is-custom" : "is-base";
                      } else {
                        text = night && night.minNights > 1 ? String(night.minNights) : "";
                        tone = "is-base";
                      }
                      if (waiting != null) {
                        text = nf.format(waiting);
                        tone = "is-pending";
                      }
                      return (
                        <div
                          key={`${k}-${iso}`}
                          {...(past ? { onPointerEnter: () => setHover({ r, d }) } : cellHandlers(r, d, k))}
                          style={{ gridRow: base + 1 + j, gridColumn: d + 2 }}
                          title={isEditing || past ? undefined : "Cliquez pour modifier"}
                          className={cn(
                            "cc-cell cc-cell--val",
                            j === rows.length - 1 && "is-last",
                            used.has(d) && !isEditing && waiting == null && "is-taken",
                            inSel(r, d) && "is-sel",
                            !past && "is-editable",
                            isEditing && "is-editing",
                            tone,
                          )}
                        >
                          {isEditing ? (
                            <input
                              autoFocus
                              inputMode="decimal"
                              defaultValue={waiting ?? currentValue(room, d, k) ?? ""}
                              aria-label={`${k === "price" ? "Prix" : "Séjour minimum"} ${room.name} ${iso}`}
                              onFocus={(e) => e.currentTarget.select()}
                              onPointerDown={(e) => e.stopPropagation()}
                              onKeyDown={(e) => {
                                const el = e.currentTarget;
                                if (e.key === "Enter" || e.key === "Tab") {
                                  e.preventDefault();
                                  el.dataset.done = "1";
                                  saveCell(room, editing, el.value, e.key === "Tab" ? (e.shiftKey ? -1 : 1) : undefined);
                                } else if (e.key === "Escape") {
                                  el.dataset.done = "1";
                                  setEditing(null);
                                }
                              }}
                              onBlur={(e) => {
                                if (e.currentTarget.dataset.done) return;
                                e.currentTarget.dataset.done = "1";
                                saveCell(room, editing, e.currentTarget.value);
                              }}
                            />
                          ) : (
                            text
                          )}
                        </div>
                      );
                    }),
                  )}
                </div>
              );
            })}

            {data.days.indexOf(today) >= 0 && (
              <div aria-hidden="true" className="cc-todayline" style={{ gridColumn: data.days.indexOf(today) + 2, gridRow: `2 / ${2 + rooms.length * rowsPerRoom}` }} />
            )}
            {hover && (
              <>
                <div aria-hidden="true" className="cc-hovercol" style={{ gridColumn: hover.d + 2, gridRow: `2 / ${2 + rooms.length * rowsPerRoom}` }} />
                <div aria-hidden="true" className="cc-hoverrow" style={{ gridColumn: `2 / ${n + 2}`, gridRow: `${2 + hover.r * rowsPerRoom} / ${2 + (hover.r + 1) * rowsPerRoom}` }} />
              </>
            )}

            <div className="cc-occlabel" style={{ gridRow: 2 + rooms.length * rowsPerRoom, gridColumn: 1 }}>
              Occupation
            </div>
            {data.days.map((iso, d) => {
              const count = data.rooms.filter((rm) => taken.get(rm.id)?.has(d)).length;
              const conf = confirmedCount(d);
              return (
                <div
                  key={`occ-${iso}`}
                  className={cn("cc-occ", count === data.rooms.length && "is-full")}
                  style={{ gridRow: 2 + rooms.length * rowsPerRoom, gridColumn: d + 2 }}
                  title={`${conf} confirmée(s), ${count - conf} demande(s) ou fermeture(s)`}
                >
                  <span className="cc-occ-bar" aria-hidden="true">
                    <i style={{ width: `${(count / Math.max(1, data.rooms.length)) * 100}%` }} />
                  </span>
                  {count}/{data.rooms.length}
                </div>
              );
            })}
          </div>
        </div>
        {(["start", "end"] as const).map((side) => (
          <button
            key={side}
            type="button"
            onClick={() => slide(side === "start" ? -1 : 1)}
            disabled={edges[side]}
            aria-label={side === "start" ? "Jours précédents" : "Jours suivants"}
            className={cn("cc-arrow", side === "start" ? "is-start" : "is-end")}
          >
            {side === "start" ? <ChevronLeft aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
          </button>
        ))}
      </div>

      <ul className="cc-legend cc-desktop">
        <li>
          <span className="cc-swatch is-conf" /> Confirmée (bloque le site)
        </li>
        <li>
          <span className="cc-swatch is-req" /> En attente
        </li>
        <li>
          <span className="cc-swatch is-pay" /> Paiement en attente (bloque)
        </li>
        <li>
          <span className="cc-swatch is-rev" /> Paiement en vérification (bloque)
        </li>
        <li>
          <span className="cc-swatch is-block" /> Fermée
        </li>
        <li>
          <b>120</b> prix modifié · <span className="adm-muted">95</span> prix de base
        </li>
        <li>Entrée ou Tab enregistre, Échap annule</li>
      </ul>

      {card && (
        <div
          role="tooltip"
          className="cc-card"
          style={{
            left: Math.min(card.x + 16, (typeof window !== "undefined" ? window.innerWidth : 1600) - 300),
            top: Math.min(card.y + 16, (typeof window !== "undefined" ? window.innerHeight : 900) - 220),
          }}
        >
          <strong>{card.b.guest}</strong>
          <ChannelLogo source={card.b.source} size={14} withLabel />
          <span className="adm-muted">
            {STATUS[card.b.status].label} · réf {card.b.ref}
          </span>
          <dl className="cc-dl">
            <dt>Séjour</dt>
            <dd>
              {shortDay(card.b.checkIn)} → {shortDay(card.b.checkOut)} · {card.b.nights} n.
            </dd>
            <dt>Personnes</dt>
            <dd>{card.b.guests}</dd>
            <dt>Montant</dt>
            <dd className="adm-num">{money(card.b.total, card.b.currency)}</dd>
            {card.b.phone && (
              <>
                <dt>Téléphone</dt>
                <dd dir="ltr">{card.b.phone}</dd>
              </>
            )}
          </dl>
          <span className="adm-muted">Cliquez pour ouvrir.</span>
        </div>
      )}

      {drawer && (
        <ActionDrawer
          selection={drawer}
          rooms={data.rooms}
          nights={data.nights}
          today={today}
          onClose={closeDrawer}
          onDone={(text) => {
            closeDrawer();
            refreshWith(text);
          }}
        />
      )}
      {panelBooking && (
        <BookingDialog
          mode="view"
          booking={panelBooking}
          rooms={data.rooms}
          depositRate={data.depositRate}
          today={today}
          onClose={() => setPanel(null)}
          onChanged={() => router.refresh()}
        />
      )}
      {blockMenu && (
        <>
          <button type="button" aria-label="Fermer" onClick={() => setBlockMenu(null)} className="cc-scrim" />
          <div role="dialog" className="cc-dialog">
            <p className="adm-h2">{blockMenu.roomId === null ? "Maison fermée" : "Chambre fermée"}</p>
            <p className="adm-muted">
              {blockMenu.roomId ? data.rooms.find((x) => x.id === blockMenu.roomId)?.name : "Toutes les chambres"} · nuits du {shortDay(blockMenu.start)} au{" "}
              {shortDay(blockMenu.end)} (départ){blockMenu.reason ? ` · ${blockMenu.reason}` : ""}
            </p>
            <div className="cc-drawer-foot">
              <button
                type="button"
                disabled={reopening}
                onClick={() =>
                  startReopen(async () => {
                    const res = await reopenBlock(blockMenu.id);
                    setBlockMenu(null);
                    if (res.ok) refreshWith(res.message);
                    else toast("error", res.error);
                  })
                }
                className="adm-btn adm-btn--primary"
              >
                {reopening && <Loader2 className="adm-spin" aria-hidden="true" />}
                Rouvrir ces nuits
              </button>
              <button type="button" onClick={() => setBlockMenu(null)} className="adm-btn">
                Garder fermé
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
