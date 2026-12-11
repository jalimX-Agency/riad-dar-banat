import { bookingPath, bookingUrl } from "@/lib/booking-access";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { getSettings } from "@/lib/settings";
import type { BookingEmailData } from "@/lib/mail";
import { loadOverrides, stayPrice } from "@/lib/rates";

/**
 * Booking logic, modelled on riadberbertowers.com/rooms:
 * the guest picks dates, sees the stay price and which rooms are free,
 * then books. A deposit (rate from site settings, 20% by default) confirms;
 * the balance is paid on arrival. Room prices are per night and cover up to
 * 2 guests; each guest beyond 2 adds the room's extraGuestPrice per night.
 * Availability is only ever queried after dates are submitted (README rule).
 */

export const MAX_NIGHTS = 60;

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
  if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > 12) return { ok: false, error: "guests" };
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
    where: { active: true, maxAdults: { gte: input.guests } },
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
    const price = stayPrice({ id: room.id, basePrice, extraGuestPrice }, stay.checkIn, stay.checkOut, input.guests, overrides);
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
      available: stay.nights >= price.minNights && !houseClosed && !taken.has(room.id),
    });
  }
  return { ok: true, nights: stay.nights, rooms: results };
}

export type BookingInput = StayInput & {
  roomId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  notes: string;
  locale: "fr" | "en" | "es";
};

export type BookingError = StayError | "name" | "email" | "taken" | "generic";

export async function createBooking(input: BookingInput): Promise<{ ok: true; reference: string; path: string; email: BookingEmailData } | { ok: false; error: BookingError }> {
  const stay = validateStay(input);
  if (!stay.ok) return stay;
  const guestName = input.guestName.trim();
  const guestEmail = input.guestEmail.trim();
  if (guestName.length < 2) return { ok: false, error: "name" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(guestEmail)) return { ok: false, error: "email" };

  try {
    const settings = await getSettings();
    const overrides = await loadOverrides(stay.checkIn, stay.checkOut, [input.roomId]);
    const booking = await db.$transaction(async (tx) => {
      const room = await tx.room.findFirst({ where: { id: input.roomId, active: true } });
      if (!room || room.maxAdults < input.guests) return null;
      // Re-check inside the transaction: two guests must never book the same nights.
      if (!(await roomIsFree(room.id, stay.checkIn, stay.checkOut, tx))) return null;
      const price = stayPrice(
        { id: room.id, basePrice: Number(room.basePrice), extraGuestPrice: room.extraGuestPrice === null ? null : Number(room.extraGuestPrice) },
        stay.checkIn,
        stay.checkOut,
        input.guests,
        overrides,
      );
      if (stay.nights < price.minNights) return null;
      const totalPrice = price.total;
      return tx.booking.create({
        data: {
          roomId: room.id,
          guestName,
          guestEmail,
          guestPhone: input.guestPhone.trim(),
          checkIn: stay.checkIn,
          checkOut: stay.checkOut,
          guests: input.guests,
          totalPrice,
          depositDue: round2(totalPrice * settings.depositRate),
          currency: room.currency,
          status: "REQUESTED",
          locale: input.locale,
          notes: input.notes.trim(),
        },
      });
    });
    if (!booking) return { ok: false, error: "taken" };
    const reference = booking.id.slice(-8).toUpperCase();
    const translation = await db.roomTranslation.findFirst({ where: { roomId: booking.roomId, locale: input.locale } });
    const email: BookingEmailData = {
      reference,
      roomName: translation?.name ?? "Dar Banat",
      guestName,
      guestEmail,
      guestPhone: input.guestPhone.trim(),
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      nights: stay.nights,
      guests: input.guests,
      totalPrice: Number(booking.totalPrice),
      depositDue: Number(booking.depositDue),
      currency: booking.currency,
      locale: input.locale,
      notes: input.notes.trim(),
      link: bookingUrl(booking.id, input.locale),
    };
    return { ok: true, reference, path: bookingPath(booking.id), email };
  } catch {
    return { ok: false, error: "generic" };
  }
}
