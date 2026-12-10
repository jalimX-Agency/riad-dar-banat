import "server-only";
import { db } from "@/lib/db";
import { bookingStatusEmail, sendMail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";

export type AdminStatus = "REQUESTED" | "CONFIRMED" | "CANCELLED";

/** Change a booking's status and email the guest on confirm / cancel. Email failure never undoes the change. */
export async function updateBookingStatus(id: string, status: AdminStatus) {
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
