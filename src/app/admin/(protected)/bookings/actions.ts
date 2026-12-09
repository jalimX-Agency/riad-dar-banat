"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { bookingStatusEmail, sendMail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const date = (form: FormData, key: string) => new Date(`${str(form, key)}T00:00:00.000Z`);

export async function setBookingStatus(form: FormData) {
  await requireUser();
  const status = str(form, "status");
  if (status !== "CONFIRMED" && status !== "CANCELLED" && status !== "REQUESTED") redirect("/admin/bookings");
  const booking = await db.booking.update({
    where: { id: str(form, "id") },
    data: { status },
    include: { room: { include: { translations: true } } },
  });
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
      // status change already saved; email failure must not break the admin action
    }
  }
  redirect("/admin/bookings");
}

export async function deleteBooking(form: FormData) {
  await requireUser();
  await db.booking.delete({ where: { id: str(form, "id") } });
  redirect("/admin/bookings");
}

export async function addBlockedDate(form: FormData) {
  await requireUser();
  const roomId = str(form, "roomId");
  const startDate = date(form, "startDate");
  const endDate = date(form, "endDate");
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) redirect("/admin/bookings");
  await db.blockedDate.create({
    data: { roomId: roomId === "house" ? null : roomId, startDate, endDate, reason: str(form, "reason") },
  });
  redirect("/admin/bookings");
}

export async function deleteBlockedDate(form: FormData) {
  await requireUser();
  await db.blockedDate.delete({ where: { id: str(form, "id") } });
  redirect("/admin/bookings");
}
