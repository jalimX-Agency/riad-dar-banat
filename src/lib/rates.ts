import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

// Stay dates are calendar days handled as UTC-midnight Dates (Postgres @db.Date). Strings are "YYYY-MM-DD".
const DAY = 86_400_000;
export const toISO = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
export const nightsBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);
export function parseDay(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || toISO(d) !== value ? null : d;
}
/** checkIn, checkIn+1 … checkOut-1 */
export function eachNight(checkIn: Date, checkOut: Date): Date[] {
  return Array.from({ length: Math.max(0, nightsBetween(checkIn, checkOut)) }, (_, i) => addDays(checkIn, i));
}
/** Today in Marrakech, as a UTC-midnight Date. */
export function todayMarrakech(): Date {
  return parseDay(new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca" }).format(new Date()))!;
}

export type Override = { roomId: string | null; startDate: Date; endDate: Date; price: number | null; minNights: number };

/**
 * Calendar overrides touching [from, to). Returns [] when the table does not exist yet
 * (schema not pushed): the site then sells at the base prices, as before.
 */
export async function loadOverrides(from: Date, to: Date, roomIds?: string[]): Promise<Override[]> {
  try {
    const rows = await db.rateOverride.findMany({
      where: { startDate: { lt: to }, endDate: { gt: from }, ...(roomIds ? { OR: [{ roomId: { in: roomIds } }, { roomId: null }] } : {}) },
      orderBy: { createdAt: "asc" },
    });
    return rows.map((r) => ({ roomId: r.roomId, startDate: r.startDate, endDate: r.endDate, price: r.price == null ? null : Number(r.price), minNights: r.minNights }));
  } catch {
    return [];
  }
}

export type SiteNight = { price: number; custom: boolean; minNights: number };

/** One night of one room: room override price > base price; minimum stay = highest that applies. */
export function siteNight(room: { id: string; basePrice: number }, night: Date, overrides: Override[]): SiteNight {
  const covering = overrides.filter((o) => o.startDate <= night && o.endDate > night && (o.roomId === room.id || o.roomId === null));
  let minNights = 1;
  for (const o of covering) minNights = Math.max(minNights, o.minNights);
  const rate = [...covering].reverse().find((o) => o.roomId === room.id && o.price != null);
  return { price: rate?.price ?? room.basePrice, custom: Boolean(rate), minNights };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Price of a stay for one room, night by night (same rule as the admin calendar).
 * Extra guests beyond 2 add extraGuestPrice per night. minNights = rule of the arrival night.
 */
export function stayPrice(
  room: { id: string; basePrice: number; extraGuestPrice: number | null },
  checkIn: Date,
  checkOut: Date,
  guests: number,
  overrides: Override[],
): { total: number; nightly: number; minNights: number } {
  const nights = eachNight(checkIn, checkOut);
  const extra = Math.max(0, guests - 2) * (room.extraGuestPrice ?? 0);
  let total = 0;
  for (const n of nights) total += siteNight(room, n, overrides).price + extra;
  const minNights = nights.length ? siteNight(room, nights[0], overrides).minNights : 1;
  return { total: round2(total), nightly: nights.length ? round2(total / nights.length) : 0, minNights };
}

type NightState = { price: number | null; minNights: number };

/**
 * Set the price and/or minimum stay of one room for a set of nights. Room overrides touching those nights are
 * rewritten so they never overlap: other nights keep their values, equal neighbours share one row,
 * nights back to "base price, 1 night" get no row at all.
 */
export async function setSiteNights(tx: Prisma.TransactionClient, roomId: string, isoNights: string[], change: { price?: number | null; minNights?: number }) {
  if (!isoNights.length || (change.price === undefined && change.minNights === undefined)) return;
  const sorted = [...new Set(isoNights)].sort();
  const first = parseDay(sorted[0])!;
  const endExclusive = addDays(parseDay(sorted[sorted.length - 1])!, 1);

  const overlapping = await tx.rateOverride.findMany({ where: { roomId, startDate: { lt: endExclusive }, endDate: { gt: first } }, orderBy: { createdAt: "asc" } });
  const state = new Map<string, NightState>();
  for (const o of overlapping) for (const n of eachNight(o.startDate, o.endDate)) state.set(toISO(n), { price: o.price == null ? null : Number(o.price), minNights: o.minNights });
  for (const iso of sorted) {
    const cur = state.get(iso) ?? { price: null, minNights: 1 };
    state.set(iso, { price: change.price !== undefined ? change.price : cur.price, minNights: change.minNights ?? cur.minNights });
  }

  const nights = [...state.entries()].filter(([, s]) => s.price != null || s.minNights > 1).sort(([a], [b]) => (a < b ? -1 : 1));
  const rows: { startDate: Date; endDate: Date; s: NightState }[] = [];
  for (const [iso, s] of nights) {
    const d = parseDay(iso)!;
    const last = rows[rows.length - 1];
    if (last && last.endDate.getTime() === d.getTime() && last.s.price === s.price && last.s.minNights === s.minNights) last.endDate = addDays(d, 1);
    else rows.push({ startDate: d, endDate: addDays(d, 1), s });
  }
  if (overlapping.length) await tx.rateOverride.deleteMany({ where: { id: { in: overlapping.map((o) => o.id) } } });
  if (rows.length)
    await tx.rateOverride.createMany({
      data: rows.map((r) => ({ roomId, startDate: r.startDate, endDate: r.endDate, price: r.s.price, minNights: Math.min(30, Math.max(1, r.s.minNights)) })),
    });
}
