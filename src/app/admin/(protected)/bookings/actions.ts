"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { updateBookingStatus } from "@/lib/admin/booking-status";
import { getAvailability } from "@/lib/booking";
import { isSource } from "@/lib/admin/booking-sources";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function setBookingStatus(form: FormData) {
  await requireUser();
  const status = str(form, "status");
  if (status !== "CONFIRMED" && status !== "CANCELLED" && status !== "REQUESTED") redirect("/admin/bookings");
  await updateBookingStatus(str(form, "id"), status);
  const back = str(form, "back");
  redirect(back.startsWith("/admin/") ? back : "/admin/bookings");
}

export async function deleteBooking(form: FormData) {
  await requireUser();
  await db.booking.delete({ where: { id: str(form, "id") } });
  redirect("/admin/bookings");
}

export async function createManualBooking(form: FormData) {
  await requireUser();
  const roomId = str(form, "roomId");
  const checkIn = str(form, "checkIn");
  const checkOut = str(form, "checkOut");
  const guests = Math.max(1, Math.min(6, Number(str(form, "guests")) || 2));
  const guestName = str(form, "guestName");
  const source = isSource(str(form, "source")) ? str(form, "source") : "direct";
  const status = str(form, "status") === "REQUESTED" ? "REQUESTED" : "CONFIRMED";
  const fail = (e: string) => redirect(`/admin/bookings?new=1&err=${e}`);
  if (!roomId || !guestName) fail("missing");
  const avail = await getAvailability("fr", { checkIn, checkOut, guests });
  if (!avail.ok) fail(avail.error);
  const room = avail.ok ? avail.rooms.find((r) => r.roomId === roomId) : undefined;
  if (!room) fail("room");
  if (room && !room.available) fail("taken");
  const manualTotal = Number(str(form, "totalPrice").replace(",", "."));
  const total = manualTotal > 0 ? manualTotal : room!.totalPrice;
  await db.booking.create({
    data: {
      roomId,
      guestName,
      guestEmail: str(form, "guestEmail"),
      guestPhone: str(form, "guestPhone"),
      checkIn: new Date(`${checkIn}T00:00:00Z`),
      checkOut: new Date(`${checkOut}T00:00:00Z`),
      guests,
      totalPrice: total,
      depositDue: Math.round(total * 20) / 100,
      currency: room!.currency,
      status,
      source,
      locale: "fr",
      notes: str(form, "notes"),
    } as never,
  });
  redirect("/admin/bookings?added=1");
}
