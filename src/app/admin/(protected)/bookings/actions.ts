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
