"use server";

import { after } from "next/server";
import { db } from "@/lib/db";
import { sendContactNotification } from "@/lib/mail";

export type ContactResult = { ok: true } | { ok: false; error: "name" | "email" | "message" | "generic" };

export async function sendMessage(input: { name: string; email: string; phone?: string; body: string; locale: string }): Promise<ContactResult> {
  const name = input.name.trim();
  const email = input.email.trim();
  const body = input.body.trim();
  if (!name) return { ok: false, error: "name" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "email" };
  if (body.length < 3) return { ok: false, error: "message" };
  try {
    await db.message.create({ data: { name, email, phone: input.phone?.trim() || null, body, locale: input.locale } });
  } catch {
    return { ok: false, error: "generic" };
  }
  after(async () => {
    await sendContactNotification({ name, email, phone: input.phone?.trim() || null, body, locale: input.locale });
  });
  return { ok: true };
}
