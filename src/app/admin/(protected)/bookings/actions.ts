"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { updateBookingStatus } from "@/lib/admin/booking-status";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function setBookingStatus(form: FormData) {
  await requireUser();
  const status = str(form, "status");
  if (!["CONFIRMED", "CANCELLED", "REQUESTED", "PAYMENT_PENDING", "PAYMENT_REVIEW"].includes(status)) redirect("/admin/bookings");
  await updateBookingStatus(str(form, "id"), status as never);
  const back = str(form, "back");
  redirect(back.startsWith("/admin/") ? back : "/admin/bookings");
}

/** The guest's private page link, for the owner to send by WhatsApp. Signed-in admins only. */
export async function guestBookingLink(id: string): Promise<string> {
  await requireUser();
  const { db } = await import("@/lib/db");
  const { bookingUrl } = await import("@/lib/booking-access");
  const b = await db.booking.findUnique({ where: { id }, select: { id: true, locale: true } });
  return b ? bookingUrl(b.id, b.locale) : "";
}
