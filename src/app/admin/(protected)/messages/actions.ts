"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

export async function setMessageRead(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  const read = formData.get("read") === "1";
  await db.message.update({ where: { id }, data: { readAt: read ? new Date() : null } });
  revalidatePath("/admin/messages");
  revalidatePath("/admin");
}

export async function deleteMessage(formData: FormData) {
  await requireUser();
  await db.message.delete({ where: { id: String(formData.get("id") ?? "") } });
  revalidatePath("/admin/messages");
  revalidatePath("/admin");
}
