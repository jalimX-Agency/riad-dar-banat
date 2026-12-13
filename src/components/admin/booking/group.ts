import type { AdminBooking } from "./BookingDialog";

/**
 * Rooms booked together (same guest, dates and channel) shown as one reservation:
 * the lead booking carries the summed guests and amounts, and every room in `members`.
 * Same rule as src/lib/booking-group.ts; a room cancelled on its own stays a line of its own.
 */
const key = (b: AdminBooking) =>
  [b.guest.trim().toLowerCase(), b.email.trim().toLowerCase(), b.phone.replace(/\D/g, ""), b.checkIn, b.checkOut, b.source, b.status === "CANCELLED" ? "x" : ""].join("|");

const round2 = (n: number) => Math.round(n * 100) / 100;

export function mergeGroups(list: AdminBooking[]): AdminBooking[] {
  const map = new Map<string, AdminBooking[]>();
  for (const b of list) {
    const k = key(b);
    const g = map.get(k);
    if (g) g.push(b);
    else map.set(k, [b]);
  }
  const out: AdminBooking[] = [];
  for (const g of map.values()) {
    g.sort((a, b) => (a.created ?? "").localeCompare(b.created ?? "") || (a.id < b.id ? -1 : 1));
    if (g.length === 1) {
      out.push(g[0]);
      continue;
    }
    const lead = g[0];
    out.push({
      ...lead,
      guests: g.reduce((n, b) => n + b.guests, 0),
      total: round2(g.reduce((n, b) => n + b.total, 0)),
      deposit: round2(g.reduce((n, b) => n + b.deposit, 0)),
      members: g,
    });
  }
  return out;
}

/** The reservation a booking id belongs to (the id of any of its rooms). */
export const findReservation = (list: AdminBooking[], id: string) => list.find((b) => b.id === id || b.members?.some((m) => m.id === id));
