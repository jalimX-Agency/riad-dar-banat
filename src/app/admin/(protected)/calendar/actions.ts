"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function toggleBlockedDay(form: FormData) {
  await requireUser();
  const roomId = str(form, "roomId");
  const day = str(form, "day");
  const month = str(form, "month");
  const start = new Date(`${day}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 86400000);
  const existing = await db.blockedDate.findFirst({
    where: { roomId, startDate: { lte: start }, endDate: { gt: start } },
  });
  if (existing) {
    if (existing.startDate.getTime() === start.getTime() && existing.endDate.getTime() === end.getTime()) {
      await db.blockedDate.delete({ where: { id: existing.id } });
    }
  } else {
    await db.blockedDate.create({ data: { roomId, startDate: start, endDate: end, reason: "Bloqué depuis le calendrier" } });
  }
  const room = str(form, "room");
  redirect(`/admin/calendar?m=${month}${room ? `&room=${room}` : ""}`);
}
