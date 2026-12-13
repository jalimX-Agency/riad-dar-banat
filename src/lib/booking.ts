import { bookingPath, bookingUrl } from "@/lib/booking-access";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { getSettings } from "@/lib/settings";
import type { BookingEmailData } from "@/lib/mail";
import { loadOverrides, stayPrice } from "@/lib/rates";
import { groupIds } from "@/lib/booking-group";

/**
 * Booking logic, modelled on riadberbertowers.com/rooms:
 * the guest picks dates, sees the stay price and which rooms are free,
 * then books. A deposit (rate from site settings, 20% by default) confirms;
 * the balance is paid on arrival. Room prices are per night and cover up to
 * 2 guests; each guest beyond 2 adds the room's extraGuestPrice per night.
 * Availability is only ever queried after dates are submitted (README rule).
 */

export const MAX_NIGHTS = 60;
/** a party can book several rooms: up to the whole house */
export const MAX_GUESTS = 20;
/** rooms in one reservation */
export const MAX_ROOMS = 6;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Nightly price for a party: base covers 2 guests, extra guests add their share. */
export function nightlyPrice(basePrice: number, extraGuestPrice: number | null, guests: number): number {
  const extra = Math.max(0, guests - 2) * (extraGuestPrice ?? 0);
  return round2(basePrice + extra);
}

export type StayInput = { checkIn: string; checkOut: string; guests: number };

export type StayError = "dates" | "past" | "tooLong" | "guests";

export type RoomAvailability = {
  roomId: string;
  slug: string;
  name: string;
  cover: string | null;
  maxAdults: number;
  basePrice: number;
  extraGuestPrice: number | null;
  nightlyPrice: number;
  currency: string;
  nights: number;
  totalPrice: number;
  depositDue: number;
  /** minimum stay required by the calendar for this arrival night */
  minNights: number;
  /** price of the stay for up to 2 guests: each guest beyond 2 adds extraGuestPrice × nights */
  baseTotal: number;
  /** share of the total asked as deposit (0.2 = 20 %) */
  depositRate: number;
  /** the whole party fits in this room alone */
  fits: boolean;
  /** free on every night and long enough for the minimum stay (whatever the party size) */
  available: boolean;
};

const DAY = 86_400_000;

function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Today in Africa/Casablanca, as a UTC date at midnight. */
function todayCasa(): Date {
  const now = new Date();
  const casa = new Date(now.toLocaleString("en-US", { timeZone: "Africa/Casablanca" }));
  return new Date(Date.UTC(casa.getFullYear(), casa.getMonth(), casa.getDate()));
}

export function validateStay(input: StayInput): { ok: true; checkIn: Date; checkOut: Date; nights: number } | { ok: false; error: StayError } {
  const checkIn = parseDate(input.checkIn);
  const checkOut = parseDate(input.checkOut);
  if (!checkIn || !checkOut || checkOut <= checkIn) return { ok: false, error: "dates" };
  if (checkIn < todayCasa()) return { ok: false, error: "past" };
  const nights = Math.round((checkOut.getTime() - checkIn.getTime()) / DAY);
  if (nights > MAX_NIGHTS) return { ok: false, error: "tooLong" };
  if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > MAX_GUESTS) return { ok: false, error: "guests" };
  return { ok: true, checkIn, checkOut, nights };
}

/** Overlap on [checkIn, checkOut): the departure day is free for the next guest. */
const overlaps = (checkIn: Date, checkOut: Date) => ({ checkIn: { lt: checkOut }, checkOut: { gt: checkIn } });

type DbLike = Pick<typeof db, "booking" | "blockedDate">;

async function roomIsFree(roomId: string, checkIn: Date, checkOut: Date, tx: DbLike = db): Promise<boolean> {
  const [booked, blocked] = await Promise.all([
    tx.booking.count({ where: { roomId, status: { in: ["CONFIRMED", "PAYMENT_PENDING", "PAYMENT_REVIEW"] }, ...overlaps(checkIn, checkOut) } }),
    tx.blockedDate.count({
      where: {
        AND: [{ OR: [{ roomId }, { roomId: null }] }, { startDate: { lt: checkOut } }, { endDate: { gt: checkIn } }],
      },
    }),
  ]);
  return booked === 0 && blocked === 0;
}

export async function getAvailability(locale: string, input: StayInput): Promise<{ ok: true; nights: number; rooms: RoomAvailability[] } | { ok: false; error: StayError }> {
  const stay = validateStay(input);
  if (!stay.ok) return stay;
  const [settings, rooms] = await Promise.all([
    getSettings(),
    db.room.findMany({
    // every room: a party larger than one room books several
    where: { active: true },
    orderBy: { order: "asc" },
    select: {
      id: true, slug: true, basePrice: true, extraGuestPrice: true, currency: true, maxAdults: true, coverImage: true, images: true,
      translations: { select: { locale: true, name: true } },
    },
    }),
  ]);
  const ids = rooms.map((r) => r.id);
  // One round trip for prices, bookings and closures of every room (was one per room).
  const [overrides, booked, blocks] = await Promise.all([
    loadOverrides(stay.checkIn, stay.checkOut, ids),
    db.booking.findMany({
      where: { roomId: { in: ids }, status: { in: ["CONFIRMED", "PAYMENT_PENDING", "PAYMENT_REVIEW"] }, ...overlaps(stay.checkIn, stay.checkOut) },
      select: { roomId: true },
      distinct: ["roomId"],
    }),
    db.blockedDate.findMany({
      where: { AND: [{ OR: [{ roomId: { in: ids } }, { roomId: null }] }, { startDate: { lt: stay.checkOut } }, { endDate: { gt: stay.checkIn } }] },
      select: { roomId: true },
    }),
  ]);
  const taken = new Set<string | null>([...booked.map((b) => b.roomId), ...blocks.map((b) => b.roomId)]);
  const houseClosed = taken.has(null);
  const results: RoomAvailability[] = [];
  for (const room of rooms) {
    const basePrice = Number(room.basePrice);
    const extraGuestPrice = room.extraGuestPrice === null ? null : Number(room.extraGuestPrice);
    const fits = room.maxAdults >= input.guests;
    const price = stayPrice({ id: room.id, basePrice, extraGuestPrice }, stay.checkIn, stay.checkOut, Math.min(input.guests, room.maxAdults), overrides);
    const base = stayPrice({ id: room.id, basePrice, extraGuestPrice }, stay.checkIn, stay.checkOut, 2, overrides);
    const nightly = price.nightly;
    const totalPrice = price.total;
    results.push({
      roomId: room.id,
      slug: room.slug,
      name: room.translations.find((t) => t.locale === locale)?.name ?? room.translations[0]?.name ?? room.slug,
      cover: mediaUrl(room.coverImage ?? room.images[0]),
      maxAdults: room.maxAdults,
      basePrice,
      extraGuestPrice,
      nightlyPrice: nightly,
      currency: room.currency,
      nights: stay.nights,
      totalPrice,
      depositDue: round2(totalPrice * settings.depositRate),
      minNights: price.minNights,
      baseTotal: base.total,
      depositRate: settings.depositRate,
      fits,
      available: stay.nights >= price.minNights && !houseClosed && !taken.has(room.id),
    });
  }
  return { ok: true, nights: stay.nights, rooms: results };
}

export type BookingRoom = { roomId: string; guests: number };

export type BookingInput = Omit<StayInput, "guests"> & {
  /** one line per room; a party larger than one room books several */
  rooms: BookingRoom[];
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  notes: string;
  locale: "fr" | "en" | "es";
};

export type BookingError = StayError | "name" | "email" | "taken" | "generic";

/** Thrown inside the transaction so that no room is booked unless every room can be. */
class Taken extends Error {}

export async function createBooking(input: BookingInput): Promise<{ ok: true; reference: string; path: string; email: BookingEmailData } | { ok: false; error: BookingError }> {
  const lines = Array.isArray(input.rooms) ? input.rooms : [];
  const roomIds = lines.map((l) => l.roomId);
  if (!lines.length || lines.length > MAX_ROOMS || new Set(roomIds).size !== lines.length) return { ok: false, error: "generic" };
  if (lines.some((l) => !Number.isInteger(l.guests) || l.guests < 1)) return { ok: false, error: "guests" };
  const totalGuests = lines.reduce((n, l) => n + l.guests, 0);
  const stay = validateStay({ checkIn: input.checkIn, checkOut: input.checkOut, guests: totalGuests });
  if (!stay.ok) return stay;
  const guestName = input.guestName.trim();
  const guestEmail = input.guestEmail.trim();
  if (guestName.length < 2) return { ok: false, error: "name" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(guestEmail)) return { ok: false, error: "email" };

  try {
    const settings = await getSettings();
    const overrides = await loadOverrides(stay.checkIn, stay.checkOut, roomIds);
    const created = await db.$transaction(async (tx) => {
      const out: { id: string; roomId: string; guests: number; totalPrice: number; depositDue: number; currency: string }[] = [];
      for (const line of lines) {
        const room = await tx.room.findFirst({ where: { id: line.roomId, active: true } });
        if (!room || room.maxAdults < line.guests) throw new Taken();
        // Re-check inside the transaction: two guests must never book the same nights.
        if (!(await roomIsFree(room.id, stay.checkIn, stay.checkOut, tx))) throw new Taken();
        const price = stayPrice(
          { id: room.id, basePrice: Number(room.basePrice), extraGuestPrice: room.extraGuestPrice === null ? null : Number(room.extraGuestPrice) },
          stay.checkIn,
          stay.checkOut,
          line.guests,
          overrides,
        );
        if (stay.nights < price.minNights) throw new Taken();
        const totalPrice = price.total;
        const depositDue = round2(totalPrice * settings.depositRate);
        const b = await tx.booking.create({
          data: {
            roomId: room.id,
            guestName,
            guestEmail,
            guestPhone: input.guestPhone.trim(),
            checkIn: stay.checkIn,
            checkOut: stay.checkOut,
            guests: line.guests,
            totalPrice,
            depositDue,
            currency: room.currency,
            status: "REQUESTED",
            locale: input.locale,
            notes: input.notes.trim(),
          },
          select: { id: true },
        });
        out.push({ id: b.id, roomId: room.id, guests: line.guests, totalPrice, depositDue, currency: room.currency });
      }
      return out;
    });
    // the reservation's own reference and link: its lead booking (same rule as everywhere else)
    const ids = await groupIds(created[0].id);
    const leadId = ids[0] ?? created[0].id;
    const reference = leadId.slice(-8).toUpperCase();
    const names = await db.roomTranslation.findMany({ where: { roomId: { in: roomIds }, locale: input.locale }, select: { roomId: true, name: true } });
    const email: BookingEmailData = {
      reference,
      roomName: created.map((c) => names.find((n) => n.roomId === c.roomId)?.name ?? "Dar Banat").join(" + "),
      guestName,
      guestEmail,
      guestPhone: input.guestPhone.trim(),
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      nights: stay.nights,
      guests: totalGuests,
      totalPrice: round2(created.reduce((n, c) => n + c.totalPrice, 0)),
      depositDue: round2(created.reduce((n, c) => n + c.depositDue, 0)),
      currency: created[0].currency,
      locale: input.locale,
      notes: input.notes.trim(),
      link: bookingUrl(leadId, input.locale),
    };
    return { ok: true, reference, path: bookingPath(leadId), email };
  } catch (e) {
    if (e instanceof Taken) return { ok: false, error: "taken" };
    return { ok: false, error: "generic" };
  }
}
