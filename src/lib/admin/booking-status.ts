import { after } from "next/server";
import "server-only";
import { db } from "@/lib/db";
import { bookingStatusEmail, depositRequestEmail, sendMail, type BookingEmailData } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { bookingUrl } from "@/lib/booking-access";
import { groupIds } from "@/lib/booking-group";

export type AdminStatus = "REQUESTED" | "PAYMENT_PENDING" | "PAYMENT_REVIEW" | "CONFIRMED" | "CANCELLED";

const BLOCKING: AdminStatus[] = ["PAYMENT_PENDING", "PAYMENT_REVIEW", "CONFIRMED"];
const ALLOWED: Record<AdminStatus, AdminStatus[]> = {
  REQUESTED: ["PAYMENT_PENDING", "CONFIRMED", "CANCELLED"],
  PAYMENT_PENDING: ["PAYMENT_REVIEW", "CONFIRMED", "CANCELLED"],
  PAYMENT_REVIEW: ["PAYMENT_PENDING", "CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CANCELLED"],
  CANCELLED: [],
};

type Member = Awaited<ReturnType<typeof loadMembers>>[number];

const loadMembers = (ids: string[]) =>
  db.booking.findMany({ where: { id: { in: ids } }, include: { room: { include: { translations: true } } } });

const round2 = (n: number) => Math.round(n * 100) / 100;

/** One e-mail for the whole reservation: room names joined, guests and amounts added up. */
export function groupEmailData(members: Member[], houseWhatsapp: string): BookingEmailData {
  const lead = members[0];
  const name = (m: Member) => m.room.translations.find((t) => t.locale === lead.locale)?.name ?? m.room.slug;
  return {
    reference: lead.id.slice(-8).toUpperCase(),
    roomName: members.map(name).join(" + "),
    guestName: lead.guestName,
    guestEmail: lead.guestEmail,
    guestPhone: lead.guestPhone ?? "",
    checkIn: lead.checkIn.toISOString().slice(0, 10),
    checkOut: lead.checkOut.toISOString().slice(0, 10),
    nights: Math.round((lead.checkOut.getTime() - lead.checkIn.getTime()) / 86400000),
    guests: members.reduce((s, m) => s + m.guests, 0),
    totalPrice: round2(members.reduce((s, m) => s + Number(m.totalPrice), 0)),
    depositDue: round2(members.reduce((s, m) => s + Number(m.depositDue), 0)),
    currency: lead.currency,
    locale: lead.locale,
    notes: lead.notes ?? "",
    link: bookingUrl(lead.id, lead.locale),
    houseWhatsapp,
  };
}

/**
 * Change the status of a reservation (every room booked together, unless `single`) and email the guest
 * once on deposit request / confirm / cancel. Email failure never undoes the change.
 */
export async function updateBookingStatus(id: string, status: AdminStatus, opts: { single?: boolean } = {}) {
  const ids = opts.single ? [id] : await groupIds(id);
  if (!ids.length) throw new Error("Réservation introuvable.");
  const before = await db.booking.findMany({ where: { id: { in: ids } }, select: { id: true, status: true, roomId: true, checkIn: true, checkOut: true } });
  const self = before.find((b) => b.id === id);
  if (!self) throw new Error("Réservation introuvable.");
  if (self.status !== status && !ALLOWED[self.status as AdminStatus].includes(status)) throw new Error("Transition de statut non autorisée.");
  // rooms of the reservation still open and not yet at this status (a room cancelled on its own stays cancelled)
  const todo = before.filter((b) => b.status !== status && b.status !== "CANCELLED" && ALLOWED[b.status as AdminStatus].includes(status));
  if (BLOCKING.includes(status)) {
    for (const m of todo) {
      const clash = await db.booking.findFirst({
        where: { id: { notIn: ids }, roomId: m.roomId, status: { in: BLOCKING }, checkIn: { lt: m.checkOut }, checkOut: { gt: m.checkIn } },
        select: { guestName: true },
      });
      if (clash) throw new Error(`Impossible : une chambre est déjà bloquée pour ${clash.guestName} sur ces nuits.`);
    }
  }
  if (todo.length) await db.booking.updateMany({ where: { id: { in: todo.map((m) => m.id) } }, data: { status } });
  // nothing changed: only "ask the deposit again" still sends its e-mail
  if (!todo.length && status !== "PAYMENT_PENDING") return;
  if (status !== "CONFIRMED" && status !== "CANCELLED" && status !== "PAYMENT_PENDING") return;

  // E-mails go out after the response: a slow mail server never holds the admin action open.
  after(async () => {
    try {
      const settings = await getSettings();
      const order = new Map(ids.map((x, i) => [x, i]));
      const members = (await loadMembers(status === "CANCELLED" ? todo.map((m) => m.id) : ids))
        .filter((m) => m.status === status)
        .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
      if (!members.length) return;
      const lead = members[0];
      if (!lead.guestEmail) return;
      const data = { ...groupEmailData(members, settings.whatsapp ? `+${settings.whatsapp}` : settings.phone), link: bookingUrl(ids[0], lead.locale), reference: ids[0].slice(-8).toUpperCase() };
      if (status === "PAYMENT_PENDING") {
        // Deposit e-mail only for direct bookings: Booking.com/Airbnb guests pay through their platform.
        if (!settings.bankIban || lead.source !== "direct" || data.depositDue <= 0) return;
        const mail = depositRequestEmail(data, {
          bankName: settings.bankName, bankHolder: settings.bankHolder, bankIban: settings.bankIban, bankSwift: settings.bankSwift,
          noteFr: settings.depositNoteFr, noteEn: settings.depositNoteEn, noteEs: settings.depositNoteEs, deadlineHours: settings.depositDeadlineHours,
        });
        await sendMail(lead.guestEmail, mail.subject, mail.text, settings.notifyEmail || settings.email, lead.locale);
        return;
      }
      const mail = bookingStatusEmail(data, status);
      await sendMail(lead.guestEmail, mail.subject, mail.text, settings.notifyEmail || settings.email, lead.locale);
    } catch {
      // status already saved
    }
  });
}
