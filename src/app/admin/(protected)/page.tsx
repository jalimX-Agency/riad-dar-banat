import Link from "next/link";
import { ArrowRight, CalendarDays, Inbox, LogIn, LogOut, MessageCircle, Moon, TriangleAlert } from "lucide-react";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { addDays, eachNight, toISO, todayMarrakech } from "@/lib/rates";
import { cn } from "@/lib/cn";
import { getSettings } from "@/lib/settings";
import { OTA_SOURCES as OTA } from "@/lib/admin/booking-sources";
import { ChannelLogo } from "@/components/admin/ChannelLogo";

export const dynamic = "force-dynamic";

const nf = new Intl.NumberFormat("fr-FR");
const money = (n: number, c: string) => `${nf.format(Math.round(n))} ${c === "EUR" ? "€" : c}`;
const dayLabel = (d: Date) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(d).replace(/\./g, "");
const open = (id: string) => `/admin/bookings?booking=${id}`;
const wa = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length >= 8 ? `https://wa.me/${d}` : null;
};
/** Rooms whose dates are held twice: two stays, or a stay inside a closure. */
function findConflicts<B extends { id: string; roomId: string; checkIn: Date; checkOut: Date; guestName: string }>(
  held: B[],
  blocks: { roomId: string | null; startDate: Date; endDate: Date }[],
) {
  const out: { roomId: string; from: Date; to: Date; what: string; bookingId: string }[] = [];
  for (let i = 0; i < held.length; i++) {
    const a = held[i];
    for (let j = i + 1; j < held.length; j++) {
      const b = held[j];
      if (a.roomId === b.roomId && a.checkIn < b.checkOut && b.checkIn < a.checkOut)
        out.push({ roomId: a.roomId, from: a.checkIn > b.checkIn ? a.checkIn : b.checkIn, to: a.checkOut < b.checkOut ? a.checkOut : b.checkOut, what: `${a.guestName} et ${b.guestName}`, bookingId: a.id });
    }
    for (const k of blocks)
      if ((k.roomId === a.roomId || k.roomId === null) && a.checkIn < k.endDate && k.startDate < a.checkOut)
        out.push({ roomId: a.roomId, from: a.checkIn > k.startDate ? a.checkIn : k.startDate, to: a.checkOut < k.endDate ? a.checkOut : k.endDate, what: `${a.guestName} et une fermeture`, bookingId: a.id });
  }
  return out;
}

/**
 * Operational dashboard (Stephen Few): one screen, what needs action first (top-left),
 * every number with its context, alerts only when there is something to do, each block opens the detail.
 */
export default async function AdminHome() {
  await requireUser();
  const today = todayMarrakech();
  const tomorrow = addDays(today, 1);
  const horizon = addDays(today, 30);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const nextMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1));
  const lastMonthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
  const lastMonthSameDay = addDays(lastMonthStart, Math.min(today.getUTCDate(), 28));

  const dashSettings = await getSettings(); // cached, no database hit
  const depositCutoff = new Date(Date.now() - dashSettings.depositDeadlineHours * 3600000);
  // every query in one parallel batch: each round trip to the database costs time
  const [rooms, active, blocks, requests, unread, recentMessages, monthConfirmed, lastMonthConfirmed, statusCounts, overdueDeposits] = await Promise.all([
    db.room.findMany({ where: { active: true }, orderBy: { order: "asc" }, include: { translations: { where: { locale: "fr" }, select: { name: true } } } }),
    db.booking.findMany({
      where: { status: { in: ["REQUESTED", "PAYMENT_PENDING", "PAYMENT_REVIEW", "CONFIRMED"] }, checkIn: { lt: horizon }, checkOut: { gt: today } },
      orderBy: { checkIn: "asc" },
      include: { room: { include: { translations: { where: { locale: "fr" }, select: { name: true } } } } },
    }),
    db.blockedDate.findMany({ where: { startDate: { lt: horizon }, endDate: { gt: today } } }),
    db.booking.findMany({
      where: { status: "REQUESTED" },
      orderBy: { createdAt: "asc" },
      take: 6,
      include: { room: { include: { translations: { where: { locale: "fr" }, select: { name: true } } } } },
    }),
    db.message.count({ where: { readAt: null } }),
    db.message.findMany({ orderBy: { createdAt: "desc" }, take: 4 }),
    db.booking.aggregate({ where: { status: "CONFIRMED", createdAt: { gte: monthStart, lt: nextMonth } }, _sum: { totalPrice: true }, _count: true }),
    db.booking.aggregate({ where: { status: "CONFIRMED", createdAt: { gte: lastMonthStart, lt: lastMonthSameDay } }, _sum: { totalPrice: true }, _count: true }),
    db.booking.groupBy({ by: ["status"], where: { status: { in: ["REQUESTED", "PAYMENT_REVIEW"] } }, _count: { _all: true } }),
    dashSettings.depositDeadlineHours > 0 ? db.booking.count({ where: { status: "PAYMENT_PENDING", updatedAt: { lt: depositCutoff } } }) : Promise.resolve(0),
  ]);
  const roomName = (r: { slug: string; translations: { name: string }[] }) => r.translations[0]?.name ?? r.slug;
  const currency = rooms[0]?.currency ?? "EUR";
  const confirmed = active.filter((b) => b.status === "CONFIRMED");
  const same = (a: Date, b: Date) => a.getTime() === b.getTime();

  // today
  const arrivals = confirmed.filter((b) => same(b.checkIn, today));
  const departures = confirmed.filter((b) => same(b.checkOut, today));
  const inHouse = confirmed.filter((b) => b.checkIn <= today && b.checkOut > today);
  const held = active.filter((b) => b.status !== "REQUESTED");
  const conflicts = findConflicts(held, blocks);
  const roomById = new Map(rooms.map((r) => [r.id, roomName(r)]));
  const nextArrival = confirmed.find((b) => b.checkIn > today);
  const balance = (b: (typeof confirmed)[number]) =>
    OTA[b.source] ? `Via ${OTA[b.source]}` : `Solde sur place ${money(Math.max(0, Number(b.totalPrice) - Number(b.depositDue)), b.currency)}`;
  const countOf = (st: string) => statusCounts.find((c) => c.status === st)?._count._all ?? 0;
  const requestsCount = countOf("REQUESTED");
  const paymentReviewCount = countOf("PAYMENT_REVIEW");
  const todo = requestsCount + paymentReviewCount + overdueDeposits + conflicts.length;

  // next 30 nights: confirmed room-nights per night
  const nights = eachNight(today, horizon);
  const perNight = nights.map((d) => ({
    d,
    conf: confirmed.filter((b) => b.checkIn <= d && b.checkOut > d).length,
    req: active.filter((b) => b.status === "REQUESTED" && b.checkIn <= d && b.checkOut > d).length,
    closed: rooms.filter((r) => blocks.some((k) => (k.roomId === r.id || k.roomId === null) && k.startDate <= d && k.endDate > d)).length,
  }));
  const capacity = Math.max(1, rooms.length);
  const sellable = perNight.reduce((s, x) => s + Math.max(0, capacity - x.closed), 0);
  const sold = perNight.reduce((s, x) => s + x.conf, 0);
  const occ30 = sellable ? Math.round((sold / sellable) * 100) : 0;
  const occ7 = (() => {
    const w = perNight.slice(0, 7);
    const sel = w.reduce((s, x) => s + Math.max(0, capacity - x.closed), 0);
    return sel ? Math.round((w.reduce((s, x) => s + x.conf, 0) / sel) * 100) : 0;
  })();
  const onBooks = confirmed.reduce((s, b) => s + Number(b.totalPrice), 0);

  const revenue = Number(monthConfirmed._sum.totalPrice ?? 0);
  const revenueLast = Number(lastMonthConfirmed._sum.totalPrice ?? 0);
  const delta = revenueLast ? Math.round(((revenue - revenueLast) / revenueLast) * 100) : null;

  // next 7 days board
  const week = nights.slice(0, 7);
  const cellOf = (roomId: string, d: Date) => {
    const here = active.filter((x) => x.roomId === roomId && x.checkIn <= d && x.checkOut > d);
    if (here.filter((x) => x.status !== "REQUESTED").length > 1) return { kind: "clash", label: `Chevauchement : ${here.map((x) => x.guestName).join(" et ")}`, start: true, short: "!" };
    const b = here[0];
    if (b) return { kind: b.status === "CONFIRMED" ? "conf" : b.status === "PAYMENT_PENDING" ? "pay" : b.status === "PAYMENT_REVIEW" ? "rev" : "req", label: b.guestName, start: same(b.checkIn, d) };
    if (blocks.some((k) => (k.roomId === roomId || k.roomId === null) && k.startDate <= d && k.endDate > d)) return { kind: "block", label: "Fermée", start: false };
    return { kind: "free", label: "", start: false };
  };
  const upcoming = confirmed.filter((b) => b.checkIn >= tomorrow && b.checkIn < addDays(today, 8)).slice(0, 6);
  const dateLine = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(today);

  return (
    <div className="adm-dash">
      <header className="adm-pagehead">
        <div>
          <p className="adm-eyebrow">{dateLine}</p>
          <h1 className="adm-h1">Tableau de bord</h1>
        </div>
        <Link href="/admin/calendar" className="adm-btn adm-btn--primary">
          <CalendarDays aria-hidden="true" /> Ouvrir le calendrier
        </Link>
      </header>

      {/* alerts: only when something waits for the owner */}
      {(conflicts.length > 0 || requestsCount > 0 || paymentReviewCount > 0 || overdueDeposits > 0 || unread > 0) && (
        <div className="adm-alerts">
          {conflicts.map((c) => (
            <Link key={`${c.bookingId}-${toISO(c.from)}-${c.what}`} href={`/admin/calendar?start=${toISO(c.from)}&booking=${c.bookingId}`} className="adm-alert adm-alert--danger">
              <TriangleAlert aria-hidden="true" />
              <span title="Deux séjours (ou un séjour et une fermeture) occupent les mêmes nuits. Déplacez ou annulez l’un des deux.">
                <strong>Chevauchement · {roomById.get(c.roomId) ?? "Chambre"}</strong> · {dayLabel(c.from)} → {dayLabel(c.to)} · {c.what}
              </span>
              <span className="adm-alert-act">Corriger</span>
              <ArrowRight aria-hidden="true" className="adm-alert-go" />
            </Link>
          ))}
          {paymentReviewCount > 0 && (
            <Link href="/admin/bookings?status=PAYMENT_REVIEW" className="adm-alert adm-alert--warn">
              <TriangleAlert aria-hidden="true" />
              <span title="Le client dit avoir payé : vérifiez le virement puis confirmez la réservation.">
                <strong>
                  {paymentReviewCount} paiement{paymentReviewCount > 1 ? "s" : ""} à vérifier
                </strong>
              </span>
              <span className="adm-alert-act">Vérifier</span>
              <ArrowRight aria-hidden="true" className="adm-alert-go" />
            </Link>
          )}
          {overdueDeposits > 0 && (
            <Link href="/admin/bookings?status=PAYMENT_PENDING" className="adm-alert adm-alert--warn">
              <TriangleAlert aria-hidden="true" />
              <span title={`Délai de ${dashSettings.depositDeadlineHours} h dépassé : relancez le client ou annulez pour libérer les dates.`}>
                <strong>
                  {overdueDeposits} acompte{overdueDeposits > 1 ? "s" : ""} en retard
                </strong>{" "}
                · plus de {dashSettings.depositDeadlineHours} h
              </span>
              <span className="adm-alert-act">Relancer</span>
              <ArrowRight aria-hidden="true" className="adm-alert-go" />
            </Link>
          )}
          {requestsCount > 0 && (
            <Link href="/admin/bookings?status=REQUESTED" className="adm-alert adm-alert--warn">
              <TriangleAlert aria-hidden="true" />
              <span title="Les dates ne sont bloquées qu’à partir de « Paiement en attente ».">
                <strong>
                  {requestsCount} demande{requestsCount > 1 ? "s" : ""} en attente
                </strong>
              </span>
              <span className="adm-alert-act">Répondre</span>
              <ArrowRight aria-hidden="true" className="adm-alert-go" />
            </Link>
          )}
          {unread > 0 && (
            <Link href="/admin/messages" className="adm-alert adm-alert--info">
              <Inbox aria-hidden="true" />
              <span title="Formulaire de contact du site">
                <strong>
                  {unread} message{unread > 1 ? "s" : ""} non lu{unread > 1 ? "s" : ""}
                </strong>
              </span>
              <span className="adm-alert-act">Lire</span>
              <ArrowRight aria-hidden="true" className="adm-alert-go" />
            </Link>
          )}
        </div>
      )}

      {/* today first: what happens at the door */}
      {/* KPI row: one number each, one baseline, explanations in tooltips; arrivals and departures live in the door block */}
      <section className="adm-today" aria-label="Indicateurs">
        <div className="adm-stat" title="Chambres avec un séjour confirmé cette nuit">
          <span className="adm-stat-l">
            <Moon aria-hidden="true" /> Ce soir
          </span>
          <span className="adm-stat-n">
            {inHouse.length}
            <small>/{rooms.length} ch.</small>
          </span>
          <span className="adm-bullet" aria-hidden="true">
            <i style={{ width: `${(inHouse.length / capacity) * 100}%` }} />
          </span>
        </div>
        <div className="adm-stat" title="Nuits confirmées ÷ nuits ouvertes à la vente (chambres fermées exclues)">
          <span className="adm-stat-l">
            <CalendarDays aria-hidden="true" /> Occupation 7 j
          </span>
          <span className="adm-stat-n">
            {occ7}
            <small>%</small>
          </span>
          <span className="adm-stat-s">30 j · {occ30} %</span>
        </div>
        <div className="adm-stat" title="Total des réservations confirmées créées ce mois-ci, comparé à la même période du mois dernier">
          <span className="adm-stat-l">Ventes du mois</span>
          <span className="adm-stat-n">{money(revenue, currency)}</span>
          <span className="adm-stat-s">
            {lastMonthConfirmed._count < 5 ? (
              <>était {money(revenueLast, currency)} · mois dernier</>
            ) : delta !== null ? (
              <>
                <b className={delta >= 0 ? "is-up" : "is-down"}>
                  {delta >= 0 ? "+" : ""}
                  {delta} %
                </b>{" "}
                vs mois dernier
              </>
            ) : (
              "—"
            )}
          </span>
        </div>
        <Link href="/admin/bookings" className={cn("adm-stat adm-stat--link", todo > 0 && "is-todo")} title="Demandes, paiements à vérifier, acomptes en retard et chevauchements">
          <span className="adm-stat-l">
            <TriangleAlert aria-hidden="true" /> À traiter
          </span>
          <span className="adm-stat-n">{todo}</span>
          <span className="adm-stat-s">{todo ? "voir la liste" : "rien en attente"}</span>
        </Link>
      </section>

      <div className="adm-dash-grid">
        {/* the week ahead, room by room */}
        <section className="adm-panel adm-span2">
          <div className="adm-panel-head">
            <h2 className="adm-h2">Les 7 prochains jours</h2>
            <Link href="/admin/calendar" className="adm-more">
              Calendrier complet <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="adm-week" style={{ gridTemplateColumns: `minmax(110px, 150px) repeat(${week.length}, minmax(0, 1fr))` }}>
            <span />
            {week.map((d) => (
              <span key={toISO(d)} className={cn("adm-week-day", same(d, today) && "is-today")}>
                {dayLabel(d)}
              </span>
            ))}
            {rooms.map((r) => (
              <div key={r.id} className="contents">
                <span className="adm-week-room">{roomName(r)}</span>
                {week.map((d) => {
                  const c = cellOf(r.id, d);
                  return (
                    <span key={toISO(d)} className={cn("adm-week-cell", `is-${c.kind}`)} title={c.label || "Libre"}>
                      {"short" in c ? c.short : c.start ? c.label.split(" ")[0] : ""}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <ul className="adm-keys">
            <li>
              <i className="is-conf" /> Confirmée
            </li>
            <li>
              <i className="is-req" /> En attente
            </li>
            <li>
              <i className="is-pay" /> Paiement en attente
            </li>
            <li>
              <i className="is-rev" /> Paiement en vérification
            </li>
            <li>
              <i className="is-block" /> Fermée
            </li>
            <li>
              <i className="is-free" /> Libre
            </li>
          </ul>
        </section>

        {/* sales with context */}
        <section className="adm-panel">
          <h2 className="adm-h2">Carnet 30 jours</h2>
          <div className="adm-metric">
            <span className="adm-metric-l" title="Montant des séjours confirmés sur les 30 prochaines nuits">Séjours confirmés</span>
            <span className="adm-metric-n">{money(onBooks, currency)}</span>
            <span className="adm-metric-s">
              {sold} / {sellable} nuits
            </span>
          </div>
          <div className="adm-spark" aria-label="Chambres confirmées par nuit, 30 prochains jours">
            {perNight.map((x) => (
              <span key={toISO(x.d)} title={`${dayLabel(x.d)} : ${x.conf} confirmée(s), ${x.req} demande(s)`}>
                <i className="is-conf" style={{ height: `${(x.conf / capacity) * 100}%` }} />
                <i className="is-req" style={{ height: `${(x.req / capacity) * 100}%` }} />
              </span>
            ))}
          </div>
          <ul className="adm-keys">
            <li>
              <i className="is-conf" /> Confirmées
            </li>
            <li>
              <i className="is-req" /> Demandes
            </li>
          </ul>
        </section>

        {/* requests to handle, oldest first */}
        <section className="adm-panel">
          <div className="adm-panel-head">
            <h2 className="adm-h2">Demandes à traiter</h2>
            <Link href="/admin/bookings?status=REQUESTED" className="adm-more">
              Toutes <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          {requests.length === 0 ? (
            <p className="adm-empty">Aucune demande en attente.</p>
          ) : (
            <ul className="adm-list">
              {requests.map((b) => (
                <li key={b.id}>
                  <Link href={open(b.id)}>
                    <strong>{b.guestName}</strong>
                    <span>
                      {roomName(b.room)} · {dayLabel(b.checkIn)} → {dayLabel(b.checkOut)}
                    </span>
                  </Link>
                  <span className="adm-num">{money(Number(b.totalPrice), b.currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-panel adm-span2 adm-door" aria-labelledby="adm-door-h">
          <div className="adm-panel-head">
            <h2 id="adm-door-h" className="adm-h2">
              À la porte aujourd’hui
            </h2>
            <Link href="/admin/bookings?status=CONFIRMED" className="adm-more">
              Réservations confirmées <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="adm-door-cols">
            {[
              { title: "Arrivées", icon: LogIn, list: arrivals, empty: nextArrival ? `Aucune arrivée. Prochaine : ${nextArrival.guestName}, ${dayLabel(nextArrival.checkIn)}.` : "Aucune arrivée prévue." },
              { title: "Départs", icon: LogOut, list: departures, empty: "Aucun départ aujourd’hui." },
              { title: "En séjour ce soir", icon: Moon, list: inHouse.filter((b) => !same(b.checkIn, today)), empty: "Personne d’autre en séjour." },
            ].map((col) => (
              <div key={col.title} className="adm-door-col">
                <h3>
                  <col.icon aria-hidden="true" /> {col.title} <span>{col.list.length}</span>
                </h3>
                {col.list.length === 0 ? (
                  <p className="adm-empty">{col.empty}</p>
                ) : (
                  <ul>
                    {col.list.map((b) => {
                      const w = b.guestPhone ? wa(b.guestPhone) : null;
                      return (
                        <li key={b.id}>
                          <Link href={open(b.id)} className="adm-door-who">
                            <strong>
                              {b.source !== "direct" && <ChannelLogo source={b.source} size={13} />} {b.guestName}
                            </strong>
                            <span>
                              {roomName(b.room)} · {b.guests} pers. · jusqu’au {dayLabel(b.checkOut)}
                            </span>
                            {col.title === "Arrivées" && <span className="adm-door-pay">{balance(b)}</span>}
                          </Link>
                          {w && (
                            <a href={w} target="_blank" rel="noreferrer" className="adm-iconbtn" aria-label={`WhatsApp ${b.guestName}`}>
                              <MessageCircle aria-hidden="true" />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
          {upcoming.length > 0 && (
            <p className="adm-door-next">
              Cette semaine :{" "}
              {upcoming.map((b, i) => (
                <span key={b.id}>
                  {i > 0 && ", "}
                  <Link href={open(b.id)}>
                    {b.guestName} ({dayLabel(b.checkIn)})
                  </Link>
                </span>
              ))}
            </p>
          )}
        </section>

        <section className="adm-panel">
          <div className="adm-panel-head">
            <h2 className="adm-h2">Messages récents</h2>
            <Link href="/admin/messages" className="adm-more">
              Boîte <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          {recentMessages.length === 0 ? (
            <p className="adm-empty">Aucun message.</p>
          ) : (
            <ul className="adm-list">
              {recentMessages.map((m) => (
                <li key={m.id}>
                  <Link href="/admin/messages">
                    <strong>
                      {!m.readAt && <i className="adm-dot" aria-label="non lu" />}
                      {m.name}
                    </strong>
                    <span>
                      {m.body.slice(0, 80)}
                      {m.body.length > 80 ? "…" : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
