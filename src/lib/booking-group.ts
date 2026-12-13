import { db } from "@/lib/db";

/**
 * A reservation of several rooms is stored as one booking per room (each room blocks its own nights).
 * Rooms booked together share the guest (name, e-mail, phone), the dates and the channel:
 * that is what ties them into one reservation. No extra column, nothing to migrate.
 * The first booking created (createdAt, then id) leads: its reference and private link stand for the reservation.
 */
export type GroupFields = { guestName: string; guestEmail: string; guestPhone: string; checkIn: Date; checkOut: Date; source: string };

export const groupKey = (b: GroupFields) =>
  [
    b.guestName.trim().toLowerCase(),
    b.guestEmail.trim().toLowerCase(),
    b.guestPhone.replace(/\D/g, ""),
    b.checkIn.toISOString().slice(0, 10),
    b.checkOut.toISOString().slice(0, 10),
    b.source,
  ].join("|");

const leadOrder = <T extends { id: string; createdAt: Date }>(a: T, b: T) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1);

/** Split a list of bookings into reservations, the lead booking first in each. */
export function groupBookings<T extends GroupFields & { id: string; createdAt: Date }>(list: T[]): T[][] {
  const map = new Map<string, T[]>();
  for (const b of list) {
    const k = groupKey(b);
    const g = map.get(k);
    if (g) g.push(b);
    else map.set(k, [b]);
  }
  return [...map.values()].map((g) => g.sort(leadOrder));
}

/** Ids of every booking of the same reservation as `id` (itself included), lead first. */
export async function groupIds(id: string): Promise<string[]> {
  const b = await db.booking.findUnique({ where: { id }, select: { guestName: true, guestEmail: true, guestPhone: true, checkIn: true, checkOut: true, source: true } });
  if (!b) return [];
  const candidates = await db.booking.findMany({
    where: { checkIn: b.checkIn, checkOut: b.checkOut, source: b.source, guestName: { equals: b.guestName, mode: "insensitive" } },
    select: { id: true, createdAt: true, guestName: true, guestEmail: true, guestPhone: true, checkIn: true, checkOut: true, source: true },
  });
  const key = groupKey(b);
  return candidates.filter((c) => groupKey(c) === key).sort(leadOrder).map((c) => c.id);
}
