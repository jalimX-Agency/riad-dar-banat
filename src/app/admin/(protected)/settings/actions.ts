"use server";

import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { SETTINGS_TAG, type ReviewItem, type ServiceItem } from "@/lib/settings";
import { depositRequestEmail, sendMailDetailed } from "@/lib/mail";
import { formatIban, isValidIban } from "@/lib/iban";
import { getSettings } from "@/lib/settings";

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

function parseReviews(form: FormData): ReviewItem[] {
  const names = form.getAll("review-name").map(String);
  const origins = form.getAll("review-origin").map(String);
  const texts = form.getAll("review-text").map(String);
  const items: ReviewItem[] = [];
  for (let i = 0; i < texts.length; i++) {
    const name = (names[i] ?? "").trim().slice(0, 60);
    const origin = (origins[i] ?? "").trim().slice(0, 60);
    const text = (texts[i] ?? "").trim().slice(0, 600);
    if (!name || !text) continue;
    items.push({ name, origin, text });
  }
  return items.slice(0, 6);
}

export async function saveSettings(form: FormData) {
  await requireUser();
  const depositPct = Number(form.get("depositPct"));
  const rawIban = str(form, "bankIban");
  if (rawIban && !isValidIban(rawIban)) redirect("/admin/settings?err=iban&tab=reservation");
  const deadlineHours = Number(form.get("depositDeadlineHours"));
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
    bankName: str(form, "bankName"),
    bankHolder: str(form, "bankHolder"),
    bankIban: rawIban ? formatIban(rawIban) : "",
    bankSwift: str(form, "bankSwift"),
    depositNoteFr: str(form, "depositNoteFr"),
    depositNoteEn: str(form, "depositNoteEn"),
    depositNoteEs: str(form, "depositNoteEs"),
    depositDeadlineHours: Number.isFinite(deadlineHours) ? Math.min(720, Math.max(0, Math.round(deadlineHours))) : 0,
    reviewScore: str(form, "reviewScore").replace(".", ",").slice(0, 5),
    reviewCount: Math.max(0, Math.round(Number(form.get("reviewCount")) || 0)),
    reviews: parseReviews(form),
  };
  await db.siteSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  revalidateTag(SETTINGS_TAG);
  const tab = str(form, "tab");
  redirect(`/admin/settings?saved=1${/^[a-z]+$/.test(tab) ? `&tab=${tab}` : ""}`);
}


export async function sendTestEmail(form: FormData) {
  await requireUser();
  const to = str(form, "testEmail") || str(form, "notifyEmail");
  const result = await sendMailDetailed(
    to,
    "Test e-mail — Riad Dar Banat",
    "Ceci est un e-mail de test envoyé depuis l'administration du site Riad Dar Banat. Si vous le recevez, l'envoi d'e-mails fonctionne : les notifications de réservations et de messages arriveront à cette adresse.",
  );
  redirect(`/admin/settings?tab=emails&test=${result.ok ? "sent" : "failed"}&to=${encodeURIComponent(to)}&reason=${encodeURIComponent(result.reason)}`);
}

/** Send a sample deposit e-mail (saved bank details, fake booking) to a test address the admin types. */
export async function sendDepositTestEmail(form: FormData) {
  await requireUser();
  const to = str(form, "depositTestEmail");
  const settings = await getSettings();
  if (!to) redirect("/admin/settings?tab=emails&dtest=missing");
  if (!settings.bankIban) redirect("/admin/settings?tab=emails&dtest=noiban");
  const checkIn = new Date(Date.now() + 30 * 86400000);
  const checkOut = new Date(Date.now() + 32 * 86400000);
  const mail = depositRequestEmail(
    {
      reference: "TEST1234",
      roomName: "Kenza",
      guestName: "Client Test",
      guestEmail: to,
      guestPhone: "",
      checkIn: checkIn.toISOString().slice(0, 10),
      checkOut: checkOut.toISOString().slice(0, 10),
      nights: 2,
      guests: 2,
      totalPrice: 220,
      depositDue: Math.round(220 * settings.depositRate * 100) / 100,
      currency: "EUR",
      locale: "fr",
      notes: "",
      houseWhatsapp: settings.whatsapp ? `+${settings.whatsapp}` : settings.phone,
    },
    { bankName: settings.bankName, bankHolder: settings.bankHolder, bankIban: settings.bankIban, bankSwift: settings.bankSwift, noteFr: settings.depositNoteFr, noteEn: settings.depositNoteEn, noteEs: settings.depositNoteEs, deadlineHours: settings.depositDeadlineHours },
  );
  const result = await sendMailDetailed(to, `[Test] ${mail.subject}`, mail.text);
  redirect(`/admin/settings?dtest=${result.ok ? "sent" : "failed"}&to=${encodeURIComponent(to)}&reason=${encodeURIComponent(result.reason)}&tab=emails`);
}
