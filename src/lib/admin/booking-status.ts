import { after } from "next/server";
import "server-only";
import { db } from "@/lib/db";
import { bookingStatusEmail, depositRequestEmail, sendMail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { bookingUrl } from "@/lib/booking-access";

export type AdminStatus = "REQUESTED" | "PAYMENT_PENDING" | "PAYMENT_REVIEW" | "CONFIRMED" | "CANCELLED";

const BLOCKING: AdminStatus[] = ["PAYMENT_PENDING", "PAYMENT_REVIEW", "CONFIRMED"];
const ALLOWED: Record<AdminStatus, AdminStatus[]> = {
  REQUESTED: ["PAYMENT_PENDING", "CONFIRMED", "CANCELLED"],
  PAYMENT_PENDING: ["PAYMENT_REVIEW", "CONFIRMED", "CANCELLED"],
  PAYMENT_REVIEW: ["PAYMENT_PENDING", "CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CANCELLED"],
  CANCELLED: [],
};

/** Change a booking's status and email the guest on confirm / cancel. Email failure never undoes the change. */
export async function updateBookingStatus(id: string, status: AdminStatus) {
  const current = await db.booking.findUnique({ where: { id }, select: { status: true, roomId: true, checkIn: true, checkOut: true } });
  if (!current) throw new Error("Réservation introuvable.");
  if (current.status !== status && !ALLOWED[current.status as AdminStatus].includes(status)) {
    throw new Error("Transition de statut non autorisée.");
  }
  if (BLOCKING.includes(status)) {
    const clash = await db.booking.findFirst({
      where: { id: { not: id }, roomId: current.roomId, status: { in: BLOCKING }, checkIn: { lt: current.checkOut }, checkOut: { gt: current.checkIn } },
      select: { guestName: true },
    });
    if (clash) throw new Error(`Impossible : la chambre est déjà bloquée pour ${clash.guestName} sur ces nuits.`);
  }
  const booking = await db.booking.update({ where: { id }, data: { status }, include: { room: { include: { translations: true } } } });
  // E-mails go out after the response: a slow mail server never holds the admin action open.
  if (status === "CONFIRMED" || status === "CANCELLED" || status === "PAYMENT_PENDING") after(async () => {
    try {
      const settings = await getSettings();
      const roomName = booking.room.translations.find((t) => t.locale === booking.locale)?.name ?? booking.room.slug;
      if (status === "PAYMENT_PENDING") {
        // Deposit e-mail only for direct bookings: Booking.com/Airbnb guests pay through their platform.
        const source = (booking as { source?: string }).source ?? "direct";
        if (settings.bankIban && booking.guestEmail && source === "direct" && Number(booking.depositDue) > 0) {
          const mail = depositRequestEmail(
            {
              reference: booking.id.slice(-8).toUpperCase(),
              roomName,
              guestName: booking.guestName,
              guestEmail: booking.guestEmail,
              guestPhone: booking.guestPhone ?? "",
              checkIn: booking.checkIn.toISOString().slice(0, 10),
              checkOut: booking.checkOut.toISOString().slice(0, 10),
              nights: Math.round((booking.checkOut.getTime() - booking.checkIn.getTime()) / 86400000),
              guests: booking.guests,
              totalPrice: Number(booking.totalPrice),
              depositDue: Number(booking.depositDue),
              currency: booking.currency,
              locale: booking.locale,
              notes: booking.notes ?? "",
              link: bookingUrl(booking.id, booking.locale),
              houseWhatsapp: settings.whatsapp ? `+${settings.whatsapp}` : settings.phone,
            },
            { bankName: settings.bankName, bankHolder: settings.bankHolder, bankIban: settings.bankIban, bankSwift: settings.bankSwift, noteFr: settings.depositNoteFr, noteEn: settings.depositNoteEn, noteEs: settings.depositNoteEs, deadlineHours: settings.depositDeadlineHours },
          );
          await sendMail(booking.guestEmail, mail.subject, mail.text, settings.notifyEmail || settings.email, booking.locale);
        }
        return;
      }
      if (!booking.guestEmail) return;
      const mail = bookingStatusEmail(
        {
          reference: booking.id.slice(-8).toUpperCase(),
          roomName,
          guestName: booking.guestName,
          guestEmail: booking.guestEmail,
          guestPhone: booking.guestPhone ?? "",
          checkIn: booking.checkIn.toISOString().slice(0, 10),
          checkOut: booking.checkOut.toISOString().slice(0, 10),
          nights: Math.round((booking.checkOut.getTime() - booking.checkIn.getTime()) / 86400000),
          guests: booking.guests,
          totalPrice: Number(booking.totalPrice),
          depositDue: Number(booking.depositDue),
          currency: booking.currency,
          locale: booking.locale,
          notes: booking.notes ?? "",
          link: bookingUrl(booking.id, booking.locale),
          houseWhatsapp: settings.whatsapp ? `+${settings.whatsapp}` : settings.phone,
        },
        status,
      );
      await sendMail(booking.guestEmail, mail.subject, mail.text, settings.notifyEmail || settings.email, booking.locale);
    } catch {
      // status already saved
    }
  });
  return booking;
}
