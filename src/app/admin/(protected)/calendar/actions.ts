"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { updateBookingStatus } from "@/lib/admin/booking-status";
import { getSettings } from "@/lib/settings";
import { isSource } from "@/lib/admin/booking-sources";
import { addDays, eachNight, loadOverrides, nightsBetween, parseDay, setSiteNights, stayPrice, toISO, todayMarrakech } from "@/lib/rates";

export type ActionResult = { ok: true; message: string } | { ok: false; error: string };

export type ApplyInput = {
  rooms: string[];
  /** first night */
  from: string;
  /** last night, inclusive */
  to: string;
  /** 0 = Sunday … 6 = Saturday; empty = every day */
  weekdays?: number[];
  /** new price per night; null = back to the room's base price */
  price?: number | null;
  minStay?: number;
  availability?: "keep" | "open" | "close";
  note?: string;
};

const PRICE_LIMITS = [10, 10_000] as const;

/** consecutive ISO nights → [start, endExclusive] */
function runs(isos: string[]) {
  const out: { start: Date; end: Date }[] = [];
  for (const iso of [...isos].sort()) {
    const d = parseDay(iso)!;
    const last = out[out.length - 1];
    if (last && last.end.getTime() === d.getTime()) last.end = addDays(d, 1);
    else out.push({ start: d, end: addDays(d, 1) });
  }
  return out;
}

const frDay = (d: Date) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }).format(d);
const frRange = (s: Date, e: Date) => {
  const last = addDays(e, -1);
  return s.getTime() === last.getTime() ? frDay(s) : `${frDay(s)} → ${frDay(last)}`;
};

const tableMissing = (e: unknown) => e instanceof Error && /rateoverride|does not exist|P2021/i.test(e.message);

/**
 * The calendar's single "apply" action: price, minimum stay, close / reopen,
 * for one or several rooms and a range of nights (optionally only some weekdays).
 */
export async function applyChanges(input: ApplyInput): Promise<ActionResult> {
  await requireUser();
  const from = parseDay(input.from);
  const to = parseDay(input.to);
  if (!from || !to || to < from) return { ok: false, error: "Dates invalides." };
  if (from < todayMarrakech()) return { ok: false, error: "Les nuits passées ne se modifient plus." };
  if (nightsBetween(from, to) > 400) return { ok: false, error: "400 nuits au maximum à la fois." };
  if (!Array.isArray(input.rooms) || !input.rooms.length || input.rooms.length > 30) return { ok: false, error: "Choisissez au moins une chambre." };
  const weekdays = (input.weekdays ?? []).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
  const price = input.price;
  if (price != null && (!Number.isFinite(price) || price < PRICE_LIMITS[0] || price > PRICE_LIMITS[1])) return { ok: false, error: `Prix refusé : entre ${PRICE_LIMITS[0]} et ${PRICE_LIMITS[1]}.` };
  const minStay = input.minStay;
  if (minStay !== undefined && (!Number.isInteger(minStay) || minStay < 1 || minStay > 30)) return { ok: false, error: "Séjour minimum refusé : entre 1 et 30 nuits." };
  const availability = input.availability ?? "keep";
  const note = String(input.note ?? "").trim().slice(0, 120);
  if (price === undefined && minStay === undefined && availability === "keep") return { ok: false, error: "Rien à modifier : indiquez un prix, un séjour minimum ou une ouverture / fermeture." };

  const isos = eachNight(from, addDays(to, 1))
    .filter((d) => !weekdays.length || weekdays.includes(d.getUTCDay()))
    .map(toISO);
  if (!isos.length) return { ok: false, error: "Aucune nuit ne correspond aux jours choisis." };
  const daySet = new Set(isos);
  const ranges = runs(isos);

  const rooms = await db.room.findMany({ where: { id: { in: input.rooms } }, include: { translations: { where: { locale: "fr" }, select: { name: true } } } });
  if (!rooms.length) return { ok: false, error: "Chambre inconnue." };
  const nameOf = (r: (typeof rooms)[number]) => r.translations[0]?.name ?? r.slug;
  const done: string[] = [];

  // 1) close: never over a confirmed stay or a request (the owner decides about requests first)
  if (availability === "close") {
    for (const room of rooms)
      for (const r of ranges) {
        const clash = await db.booking.findFirst({
          where: { roomId: room.id, status: { in: ["REQUESTED", "PAYMENT_PENDING", "PAYMENT_REVIEW", "CONFIRMED"] }, checkIn: { lt: r.end }, checkOut: { gt: r.start } },
          select: { guestName: true, id: true },
        });
        if (clash) return { ok: false, error: `${nameOf(room)} a déjà une réservation (${clash.guestName}, réf ${clash.id.slice(-8).toUpperCase()}) sur ${frRange(r.start, r.end)}. Rien n’a été fermé.` };
      }
    const creates = [];
    for (const room of rooms) {
      const existing = await db.blockedDate.findMany({ where: { OR: [{ roomId: room.id }, { roomId: null }], startDate: { lt: addDays(to, 1) }, endDate: { gt: from } } });
      const closed = new Set(existing.flatMap((k) => eachNight(k.startDate, k.endDate).map(toISO)));
      for (const r of runs(isos.filter((d) => !closed.has(d)))) creates.push(db.blockedDate.create({ data: { roomId: room.id, startDate: r.start, endDate: r.end, reason: note } }));
    }
    if (creates.length) await db.$transaction(creates);
    done.push("fermée");
  }

  // 2) reopen: cut the chosen nights out of this room's closures (house-wide closures are reopened from their bar)
  if (availability === "open") {
    for (const room of rooms) {
      const blocks = await db.blockedDate.findMany({ where: { roomId: room.id, startDate: { lt: addDays(to, 1) }, endDate: { gt: from } } });
      for (const b of blocks) {
        const keep = eachNight(b.startDate, b.endDate).map(toISO).filter((d) => !daySet.has(d));
        await db.$transaction([
          db.blockedDate.delete({ where: { id: b.id } }),
          ...runs(keep).map((r) => db.blockedDate.create({ data: { roomId: b.roomId, startDate: r.start, endDate: r.end, reason: b.reason } })),
        ]);
      }
    }
    done.push("rouverte");
  }

  // 3) price / minimum stay
  if (price !== undefined || minStay !== undefined) {
    try {
      await db.$transaction(
        async (tx) => {
          for (const room of rooms) await setSiteNights(tx, room.id, isos, { price, minNights: minStay });
        },
        { maxWait: 10_000, timeout: 20_000 },
      );
    } catch (e) {
      if (tableMissing(e)) return { ok: false, error: "Les prix par nuit ne sont pas encore activés : la base de données doit être mise à jour (prisma db push)." };
      throw e;
    }
    if (price === null) done.push("prix de base");
    else if (price !== undefined) done.push(`${price} ${rooms[0].currency === "EUR" ? "€" : rooms[0].currency} / nuit`);
    if (minStay !== undefined) done.push(`séjour min. ${minStay} nuit${minStay > 1 ? "s" : ""}`);
  }

  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
  const scope = `${rooms.length > 1 ? `${rooms.length} chambres` : nameOf(rooms[0])} · ${isos.length} nuit${isos.length > 1 ? "s" : ""}`;
  return { ok: true, message: `${scope} : ${done.join(", ")}.` };
}

/** Reopen all the nights of one closure (click on a closure bar). */
export async function reopenBlock(id: string): Promise<ActionResult> {
  await requireUser();
  await db.blockedDate.deleteMany({ where: { id } });
  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
  return { ok: true, message: "Nuits rouvertes à la réservation." };
}

export type BookingEdit = {
  id: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  total: number;
  notes: string;
};

/** Site price for a stay (used by the edit form's "recalculate" button). */
export async function quoteStay(roomId: string, checkIn: string, checkOut: string, guests: number): Promise<{ ok: true; total: number; nights: number } | { ok: false; error: string }> {
  await requireUser();
  const from = parseDay(checkIn);
  const to = parseDay(checkOut);
  if (!from || !to || to <= from) return { ok: false, error: "Dates invalides." };
  const room = await db.room.findUnique({ where: { id: roomId }, select: { id: true, basePrice: true, extraGuestPrice: true } });
  if (!room) return { ok: false, error: "Chambre inconnue." };
  const overrides = await loadOverrides(from, to, [room.id]);
  const p = stayPrice({ id: room.id, basePrice: Number(room.basePrice), extraGuestPrice: room.extraGuestPrice == null ? null : Number(room.extraGuestPrice) }, from, to, guests, overrides);
  return { ok: true, total: p.total, nights: nightsBetween(from, to) };
}

const ACTIVE = ["REQUESTED", "PAYMENT_PENDING", "PAYMENT_REVIEW", "CONFIRMED"] as const;

type StayFields = Omit<BookingEdit, "id" | "total"> & { total: number | null };

/** Shared checks for creating and editing a booking: one round trip for the room, clashes, closures and settings. */
async function checkStay(input: StayFields, excludeId?: string) {
  const checkIn = parseDay(input.checkIn);
  const checkOut = parseDay(input.checkOut);
  if (!checkIn || !checkOut || checkOut <= checkIn) return { ok: false as const, error: "Le départ doit être après l’arrivée." };
  if (nightsBetween(checkIn, checkOut) > 60) return { ok: false as const, error: "60 nuits au maximum." };
  const guests = Math.trunc(Number(input.guests));
  if (!Number.isFinite(guests) || guests < 1 || guests > 12) return { ok: false as const, error: "Nombre de personnes invalide." };
  const guestName = String(input.guestName ?? "").trim().slice(0, 120);
  const guestEmail = String(input.guestEmail ?? "").trim().toLowerCase().slice(0, 160);
  if (guestName.length < 2) return { ok: false as const, error: "Indiquez le nom du client." };
  if (guestEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) return { ok: false as const, error: "Adresse e-mail invalide." };
  if (input.total != null && (!Number.isFinite(input.total) || input.total < 0 || input.total > 100_000)) return { ok: false as const, error: "Montant invalide." };

  const [room, clash, block, settings] = await Promise.all([
    db.room.findUnique({ where: { id: input.roomId }, select: { id: true, slug: true, maxAdults: true, currency: true, basePrice: true, extraGuestPrice: true, translations: { where: { locale: "fr" }, select: { name: true } } } }),
    db.booking.findFirst({
      where: { ...(excludeId && { id: { not: excludeId } }), roomId: input.roomId, status: { in: [...ACTIVE] }, checkIn: { lt: checkOut }, checkOut: { gt: checkIn } },
      select: { guestName: true, id: true },
    }),
    db.blockedDate.findFirst({ where: { OR: [{ roomId: input.roomId }, { roomId: null }], startDate: { lt: checkOut }, endDate: { gt: checkIn } } }),
    getSettings(),
  ]);
  if (!room) return { ok: false as const, error: "Chambre inconnue." };
  const roomName = room.translations[0]?.name ?? room.slug;
  if (clash) return { ok: false as const, error: `${roomName} est déjà réservée sur ces nuits (${clash.guestName}, réf ${clash.id.slice(-8).toUpperCase()}). Rien n’a été enregistré.` };
  if (block) return { ok: false as const, error: `${roomName} est fermée du ${frRange(block.startDate, block.endDate)}. Rouvrez ces nuits d’abord.` };

  let total = input.total;
  if (total == null) {
    const overrides = await loadOverrides(checkIn, checkOut, [room.id]);
    total = stayPrice({ id: room.id, basePrice: Number(room.basePrice), extraGuestPrice: room.extraGuestPrice == null ? null : Number(room.extraGuestPrice) }, checkIn, checkOut, guests, overrides).total;
  }
  total = Math.round(total * 100) / 100;
  const warn = guests > room.maxAdults ? ` Attention : ${roomName} accueille ${room.maxAdults} personnes au maximum.` : "";
  return {
    ok: true as const,
    warn,
    room,
    data: {
      roomId: room.id,
      checkIn,
      checkOut,
      guests,
      guestName,
      guestEmail,
      guestPhone: String(input.guestPhone ?? "").trim().slice(0, 40),
      totalPrice: total,
      depositDue: Math.round(total * settings.depositRate * 100) / 100,
      notes: String(input.notes ?? "").trim().slice(0, 2000),
    },
  };
}

/**
 * Edit a booking: room, dates, guests, contact, amount, note.
 * Refused when the new nights overlap another active booking or a closure. No email is sent.
 */
export async function updateBookingDetails(input: BookingEdit): Promise<ActionResult> {
  await requireUser();
  const [current, checked] = await Promise.all([db.booking.findUnique({ where: { id: input.id }, select: { status: true } }), checkStay(input, input.id)]);
  if (!current) return { ok: false, error: "Réservation introuvable." };
  if (current.status === "CANCELLED") return { ok: false, error: "Une réservation annulée ne se modifie plus." };
  if (!checked.ok) return checked;
  await db.booking.update({ where: { id: input.id }, data: checked.data });
  revalidatePath("/admin", "layout");
  return { ok: true, message: `Réservation de ${checked.data.guestName} mise à jour.${checked.warn}` };
}

export type BookingCreate = Omit<BookingEdit, "id" | "total"> & { total: number | null; source: string; status: string };

/** A booking received elsewhere (Booking.com, Airbnb, WhatsApp, phone, walk-in): blocks the nights like a site booking. No email. */
export async function createBooking(input: BookingCreate): Promise<ActionResult & { id?: string }> {
  await requireUser();
  const checkIn = parseDay(input.checkIn);
  if (checkIn && checkIn < todayMarrakech()) return { ok: false, error: "La date d’arrivée est passée." };
  const checked = await checkStay(input);
  if (!checked.ok) return checked;
  const status = (ACTIVE as readonly string[]).includes(input.status) ? (input.status as (typeof ACTIVE)[number]) : "CONFIRMED";
  const source = isSource(input.source) ? input.source : "other";
  const created = await db.booking.create({ data: { ...checked.data, currency: checked.room.currency, status, source, locale: "fr" }, select: { id: true } });
  revalidatePath("/admin", "layout");
  return { ok: true, id: created.id, message: `Réservation de ${checked.data.guestName} ajoutée : les nuits sont bloquées.${checked.warn}` };
}

/** Remove a cancelled booking for good. */
export async function deleteCancelledBooking(id: string): Promise<ActionResult> {
  await requireUser();
  const r = await db.booking.deleteMany({ where: { id, status: "CANCELLED" } });
  if (r.count) await (await import("@/lib/proofs")).deleteProof(id);
  if (!r.count) return { ok: false, error: "Seule une réservation annulée peut être supprimée." };
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Réservation supprimée." };
}

/** Advance, confirm or cancel a booking from the calendar panel (confirm / cancel email the guest). */
export async function setStatusFromCalendar(id: string, status: "PAYMENT_PENDING" | "PAYMENT_REVIEW" | "CONFIRMED" | "CANCELLED"): Promise<ActionResult> {
  await requireUser();
  try {
    await updateBookingStatus(id, status);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Le statut n’a pas pu être changé." };
  }
  revalidatePath("/admin", "layout");
  const message =
    status === "CONFIRMED" ? "Paiement confirmé, réservation confirmée : le client est prévenu par e-mail."
    : status === "CANCELLED" ? "Réservation annulée, le client est prévenu par e-mail."
    : status === "PAYMENT_PENDING" ? "Statut : paiement en attente. Les dates sont bloquées."
    : "Statut : paiement en vérification. Les dates restent bloquées.";
  return { ok: true, message };
}
