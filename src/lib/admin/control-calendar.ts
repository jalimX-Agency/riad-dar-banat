import "server-only";
import { db } from "@/lib/db";
import { eachNight, loadOverrides, siteNight, toISO } from "@/lib/rates";
import { getSettings } from "@/lib/settings";

// Everything the admin control calendar shows, in one serialisable object.
// No channel manager yet: one price row (the site's), minimum stay, bookings and closures.

export type CalRoom = { id: string; slug: string; name: string; basePrice: number; extraGuestPrice: number | null; currency: string; maxAdults: number };
export type CalBooking = {
  id: string;
  ref: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  status: "REQUESTED" | "PAYMENT_PENDING" | "PAYMENT_REVIEW" | "CONFIRMED";
  guest: string;
  guests: number;
  phone: string;
  email: string;
  total: number;
  deposit: number;
  currency: string;
  notes: string;
  /** direct | booking | airbnb | whatsapp | phone | walkin | other */
  source: string;
  /** ISO time the booking was made (the first room of a reservation leads it) */
  created?: string;
};
/** roomId null = the whole house is closed */
export type CalBlock = { id: string; roomId: string | null; start: string; end: string; reason: string };
export type CalNight = { date: string; price: number; custom: boolean; minNights: number };

export type CalendarData = {
  from: string;
  /** exclusive */
  to: string;
  days: string[];
  rooms: CalRoom[];
  bookings: CalBooking[];
  blocks: CalBlock[];
  /** roomId → one entry per day */
  nights: Record<string, CalNight[]>;
  /** false until the RateOverride table exists (prisma db push not run yet) */
  ratesReady: boolean;
  /** share of the total asked as deposit (0.2 = 20 %) */
  depositRate: number;
};

export async function loadCalendar(from: Date, to: Date): Promise<CalendarData> {
  const [roomRows, bookingRows, blockRows, overrides, ratesReady, settings] = await Promise.all([
    db.room.findMany({ where: { active: true }, orderBy: { order: "asc" }, include: { translations: { select: { locale: true, name: true } } } }),
    db.booking.findMany({ where: { status: { in: ["REQUESTED", "PAYMENT_PENDING", "PAYMENT_REVIEW", "CONFIRMED"] }, checkIn: { lt: to }, checkOut: { gt: from } }, orderBy: { checkIn: "asc" },
      select: { id: true, roomId: true, checkIn: true, checkOut: true, status: true, guestName: true, guests: true, guestPhone: true, guestEmail: true, totalPrice: true, depositDue: true, currency: true, notes: true, source: true, createdAt: true },
    }),
    db.blockedDate.findMany({ where: { startDate: { lt: to }, endDate: { gt: from } } }),
    loadOverrides(from, to),
    db.rateOverride.count({ take: 1 }).then(() => true).catch(() => false),
    getSettings(),
  ]);

  const rooms: CalRoom[] = roomRows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.translations.find((t) => t.locale === "fr")?.name ?? r.slug,
    basePrice: Number(r.basePrice),
    extraGuestPrice: r.extraGuestPrice == null ? null : Number(r.extraGuestPrice),
    currency: r.currency,
    maxAdults: r.maxAdults,
  }));

  const dayDates = eachNight(from, to);
  const nights: Record<string, CalNight[]> = {};
  for (const room of rooms) {
    nights[room.id] = dayDates.map((d) => {
      const s = siteNight(room, d, overrides);
      return { date: toISO(d), price: s.price, custom: s.custom, minNights: s.minNights };
    });
  }

  return {
    from: toISO(from),
    to: toISO(to),
    days: dayDates.map(toISO),
    rooms,
    bookings: bookingRows.map((b) => ({
      id: b.id,
      ref: b.id.slice(-8).toUpperCase(),
      roomId: b.roomId,
      checkIn: toISO(b.checkIn),
      checkOut: toISO(b.checkOut),
      nights: Math.round((b.checkOut.getTime() - b.checkIn.getTime()) / 86_400_000),
      status: b.status === "CONFIRMED" ? "CONFIRMED" : b.status === "PAYMENT_PENDING" ? "PAYMENT_PENDING" : b.status === "PAYMENT_REVIEW" ? "PAYMENT_REVIEW" : "REQUESTED",
      guest: b.guestName,
      guests: b.guests,
      phone: b.guestPhone,
      email: b.guestEmail,
      total: Number(b.totalPrice),
      deposit: Number(b.depositDue),
      currency: b.currency,
      notes: b.notes,
      source: b.source,
      created: b.createdAt.toISOString(),
    })),
    blocks: blockRows.map((k) => ({ id: k.id, roomId: k.roomId, start: toISO(k.startDate), end: toISO(k.endDate), reason: k.reason })),
    nights,
    ratesReady,
    depositRate: settings.depositRate,
  };
}
