"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { updateBookingStatus } from "@/lib/admin/booking-status";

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
