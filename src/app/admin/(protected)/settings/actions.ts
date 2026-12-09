"use server";

import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { SETTINGS_TAG, type ServiceItem } from "@/lib/settings";
import { sendMailDetailed } from "@/lib/mail";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function parseServices(form: FormData): ServiceItem[] {
  const icons = form.getAll("service-icon").map(String);
  const frs = form.getAll("service-fr").map(String);
  const ens = form.getAll("service-en").map(String);
  const ess = form.getAll("service-es").map(String);
  const items: ServiceItem[] = [];
  for (let i = 0; i < frs.length; i++) {
    const fr = (frs[i] ?? "").trim();
    const en = (ens[i] ?? "").trim();
    const es = (ess[i] ?? "").trim();
    if (!fr && !en && !es) continue;
    items.push({ icon: (icons[i] ?? "sparkles").trim() || "sparkles", fr, en, es });
  }
  return items;
}

export async function saveSettings(form: FormData) {
  await requireUser();
  const depositPct = Number(form.get("depositPct"));
  const data = {
    depositRate: Number.isFinite(depositPct) ? Math.min(100, Math.max(0, depositPct)) / 100 : 0.2,
    checkInTime: str(form, "checkInTime") || "13:00",
    checkOutTime: str(form, "checkOutTime") || "12:00",
    phone: str(form, "phone"),
    phone2: str(form, "phone2"),
    notifyEmail: str(form, "notifyEmail"),
    bookingUrl: str(form, "bookingUrl"),
    whatsapp: str(form, "whatsapp"),
    email: str(form, "email") || "info@riaddarbanat.com",
    addressFr: str(form, "addressFr"),
    addressEn: str(form, "addressEn"),
    addressEs: str(form, "addressEs"),
    heroVideoKey: str(form, "heroVideoKey") || null,
    heroPosterKey: str(form, "heroPosterKey") || null,
    locationFr: str(form, "locationFr"),
    locationEn: str(form, "locationEn"),
    locationEs: str(form, "locationEs"),
    houseRulesFr: str(form, "houseRulesFr"),
    houseRulesEn: str(form, "houseRulesEn"),
    houseRulesEs: str(form, "houseRulesEs"),
    services: parseServices(form),
  };
  await db.siteSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  revalidateTag(SETTINGS_TAG);
  redirect("/admin/settings?saved=1");
}


export async function sendTestEmail(form: FormData) {
  await requireUser();
  const to = str(form, "testEmail") || str(form, "notifyEmail");
  const result = await sendMailDetailed(
    to,
    "Test e-mail — Riad Dar Banat",
    "Ceci est un e-mail de test envoyé depuis l'administration du site Riad Dar Banat. Si vous le recevez, l'envoi d'e-mails fonctionne : les notifications de réservations et de messages arriveront à cette adresse.",
  );
  redirect(`/admin/settings?test=${result.ok ? "sent" : "failed"}&to=${encodeURIComponent(to)}&reason=${encodeURIComponent(result.reason)}`);
}
