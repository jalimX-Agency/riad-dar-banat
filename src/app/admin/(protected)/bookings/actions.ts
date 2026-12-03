"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const date = (form: FormData, key: string) => new Date(`${str(form, key)}T00:00:00.000Z`);

export async function setBookingStatus(form: FormData) {
  await requireUser();
  const status = str(form, "status");
  if (status !== "CONFIRMED" && status !== "CANCELLED" && status !== "REQUESTED") redirect("/admin/bookings");
  await db.booking.update({ where: { id: str(form, "id") }, data: { status } });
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
