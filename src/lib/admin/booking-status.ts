import "server-only";
import { db } from "@/lib/db";
import { bookingStatusEmail, sendMail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";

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
  if (status === "CONFIRMED" || status === "CANCELLED") {
    try {
      const settings = await getSettings();
      const roomName = booking.room.translations.find((t) => t.locale === booking.locale)?.name ?? booking.room.slug;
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
          houseWhatsapp: settings.whatsapp ? `+${settings.whatsapp}` : settings.phone,
        },
        status,
      );
      await sendMail(booking.guestEmail, mail.subject, mail.text, settings.notifyEmail || settings.email, booking.locale);
    } catch {
      // status already saved
    }
  }
  return booking;
}
