"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { sendMailDetailed } from "@/lib/mail";
import { getSettings } from "@/lib/settings";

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

export async function sendReply(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  const text = String(formData.get("reply") ?? "").trim();
  const msg = await db.message.findUnique({ where: { id } });
  if (!msg || !text) redirect("/admin/messages?reply=empty");
  const settings = await getSettings();
  const first = msg.name.trim().split(/\s+/)[0] ?? msg.name;
  const signature = ["Riad Dar Banat", "24 Derb Chorafa, Arset Loughzail, Médina, Marrakech", settings.phone, settings.email].filter(Boolean).join("\n");
  const greeting = msg.locale === "en" ? `Hello ${first},` : msg.locale === "es" ? `Hola ${first}:` : `Bonjour ${first},`;
  const closing = msg.locale === "en" ? "Warm regards," : msg.locale === "es" ? "Un cordial saludo," : "Bien cordialement,";
  const subject = msg.locale === "en" ? "Re: Your message — Riad Dar Banat" : msg.locale === "es" ? "Re: Su mensaje — Riad Dar Banat" : "Re : Votre message — Riad Dar Banat";
  const body = `${greeting}\n\n${text}\n\n${closing}\n${signature}`;
  const result = await sendMailDetailed(msg.email, subject, body, settings.notifyEmail || settings.email, msg.locale);
  if (result.ok) {
    await (db as unknown as { messageReply: { create: (a: { data: { messageId: string; body: string } }) => Promise<unknown> } }).messageReply.create({ data: { messageId: id, body: text } });
    await db.message.update({ where: { id }, data: { readAt: new Date() } });
    redirect(`/admin/messages?reply=sent&to=${encodeURIComponent(msg.email)}`);
  }
  redirect(`/admin/messages?reply=failed&reason=${encodeURIComponent(result.reason)}`);
}

export async function clearThread(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") || "");
  if (id) {
    await (db as unknown as { messageReply: { deleteMany: (a: unknown) => Promise<unknown> } }).messageReply.deleteMany({ where: { messageId: id } });
  }
  revalidatePath("/admin/messages");
}
