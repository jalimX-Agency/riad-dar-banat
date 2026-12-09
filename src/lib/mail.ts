/**
 * Transactional email via Resend's REST API.
 * Without RESEND_API_KEY + MAIL_FROM the site still works: sends are skipped
 * and logged, so bookings and messages are never lost to a mail outage.
 * All calls happen in after() (README rule: third-party calls after the response).
 */

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

export function houseEmail() {
  return process.env.HOUSE_EMAIL || process.env.ADMIN_EMAIL || "";
}

/**
 * Where house notifications (contact messages, new bookings) land:
 * HOUSE_EMAIL / ADMIN_EMAIL env when set, otherwise the contact e-mail
 * from the admin settings (info@riaddarbanat.com) — so notifications
 * reach the house inbox without extra env configuration.
 */
export async function houseNotifyEmail(): Promise<string> {
  // The admin "E-mail actif" setting wins over env, so the owner can switch
  // test/production routing from the settings page alone.
  try {
    const { getSettings } = await import("@/lib/settings");
    const settings = await getSettings();
    if (settings.notifyEmail) return settings.notifyEmail;
    const fromEnv = houseEmail();
    if (fromEnv) return fromEnv;
    return settings.email || "";
  } catch {
    return houseEmail() || "";
  }
}

export type MailResult = { ok: boolean; reason: string };

export async function sendMailDetailed(to: string, subject: string, text: string, replyTo?: string): Promise<MailResult> {
  if (!to) return { ok: false, reason: "no-address" };
  if (!mailConfigured()) return { ok: false, reason: "not-configured" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, reason: `resend-${res.status}:${body.slice(0, 180)}` };
    }
    return { ok: true, reason: "sent" };
  } catch (err) {
    return { ok: false, reason: `network:${err instanceof Error ? err.message : "unknown"}` };
  }
}

export async function sendMail(to: string, subject: string, text: string, replyTo?: string): Promise<boolean> {
  if (!to) return false;
  if (!mailConfigured()) {
    console.info(`[mail:skipped] to=${to} subject="${subject}" (RESEND_API_KEY/MAIL_FROM not set)`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!res.ok) console.error(`[mail:failed] to=${to} status=${res.status}`);
    return res.ok;
  } catch (err) {
    console.error(`[mail:failed] to=${to}`, err);
    return false;
  }
}

export type BookingEmailData = {
  reference: string;
  roomName: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalPrice: number;
  depositDue: number;
  currency: string;
  locale: string;
  notes: string;
  houseWhatsapp?: string;
};

const fmtDate = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : "en-GB", { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

const money = (n: number, currency: string, locale = "fr") =>
  `${n.toLocaleString(locale === "es" ? "es-ES" : "fr-FR")} ${currency}`;

export function bookingStatusEmail(d: BookingEmailData, status: "CONFIRMED" | "CANCELLED") {
  const waDigits = (d.houseWhatsapp ?? "").replace(/\D/g, "");
  const wa = waDigits ? `https://wa.me/${waDigits} (${d.houseWhatsapp})` : "";
  const dates = `${fmtDate(d.checkIn, d.locale)} → ${fmtDate(d.checkOut, d.locale)}`;
  if (status === "CONFIRMED") {
    if (d.locale === "en") return { subject: `Your booking is confirmed — Dar Banat (ref. ${d.reference})`, text: [`Hello ${d.guestName},`, ``, `Good news: your booking is confirmed.`, ``, `Room: ${d.roomName}`, `Dates: ${dates} (${d.nights} night${d.nights > 1 ? "s" : ""})`, `Guests: ${d.guests}`, `Stay price: ${money(d.totalPrice, d.currency)}`, `20% deposit: ${money(d.depositDue, d.currency)}`, `Balance on arrival: ${money(d.totalPrice - d.depositDue, d.currency)}`, ``, `Check-in from 13:00, check-out by 12:00. Breakfast is included.`, wa ? `WhatsApp: ${wa}` : ``, ``, `We look forward to welcoming you.`, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Marrakech Medina`].filter((l) => l !== "").join("\n") };
    if (d.locale === "es") return { subject: `Su reserva está confirmada — Dar Banat (ref. ${d.reference})`, text: [`Hola ${d.guestName}:`, ``, `Buenas noticias: su reserva está confirmada.`, ``, `Habitación: ${d.roomName}`, `Fechas: ${dates} (${d.nights} noche${d.nights > 1 ? "s" : ""})`, `Huéspedes: ${d.guests}`, `Precio de la estancia: ${money(d.totalPrice, d.currency, "es")}`, `Depósito del 20%: ${money(d.depositDue, d.currency, "es")}`, `Resto a la llegada: ${money(d.totalPrice - d.depositDue, d.currency, "es")}`, ``, `Entrada desde las 13:00, salida hasta las 12:00. Desayuno incluido.`, wa ? `WhatsApp: ${wa}` : ``, ``, `Le esperamos con ilusión.`, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Medina de Marrakech`].filter((l) => l !== "").join("\n") };
    return { subject: `Votre réservation est confirmée — Dar Banat (réf. ${d.reference})`, text: [`Bonjour ${d.guestName},`, ``, `Bonne nouvelle : votre réservation est confirmée.`, ``, `Chambre : ${d.roomName}`, `Dates : ${dates} (${d.nights} nuit${d.nights > 1 ? "s" : ""})`, `Voyageurs : ${d.guests}`, `Prix du séjour : ${money(d.totalPrice, d.currency)}`, `Acompte de 20 % : ${money(d.depositDue, d.currency)}`, `Reste à l'arrivée : ${money(d.totalPrice - d.depositDue, d.currency)}`, ``, `Arrivée à partir de 13 h, départ avant 12 h. Petit déjeuner inclus.`, wa ? `WhatsApp : ${wa}` : ``, ``, `Au plaisir de vous accueillir.`, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Médina, Marrakech`].filter((l) => l !== "").join("\n") };
  }
  if (d.locale === "en") return { subject: `Your booking request — Dar Banat (ref. ${d.reference})`, text: [`Hello ${d.guestName},`, ``, `We are sorry: we cannot confirm your booking request for ${dates} (${d.roomName}).`, ``, `Please contact us and we will gladly look for other dates.`, wa ? `WhatsApp: ${wa}` : ``, ``, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Marrakech Medina`].filter((l) => l !== "").join("\n") };
  if (d.locale === "es") return { subject: `Su solicitud de reserva — Dar Banat (ref. ${d.reference})`, text: [`Hola ${d.guestName}:`, ``, `Lo sentimos: no podemos confirmar su solicitud para ${dates} (${d.roomName}).`, ``, `Escríbanos y buscaremos otras fechas con gusto.`, wa ? `WhatsApp: ${wa}` : ``, ``, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Medina de Marrakech`].filter((l) => l !== "").join("\n") };
  return { subject: `Votre demande de réservation — Dar Banat (réf. ${d.reference})`, text: [`Bonjour ${d.guestName},`, ``, `Nous sommes désolés : nous ne pouvons pas confirmer votre demande pour ${dates} (${d.roomName}).`, ``, `Écrivez-nous et nous chercherons d'autres dates avec plaisir.`, wa ? `WhatsApp : ${wa}` : ``, ``, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Médina, Marrakech`].filter((l) => l !== "").join("\n") };
}

export function bookingGuestEmail(d: BookingEmailData) {
  const balance = d.totalPrice - d.depositDue;
  const waDigits = (d.houseWhatsapp ?? "").replace(/\D/g, "");
  const waLine = (label: string, sep = " : ") => (waDigits ? `${label}${sep}https://wa.me/${waDigits} (${d.houseWhatsapp})` : "");
  if (d.locale === "fr") {
    return {
      subject: `Votre demande de réservation — Dar Banat (réf. ${d.reference})`,
      text: [
        `Bonjour ${d.guestName},`,
        ``,
        `Merci pour votre demande. Voici le récapitulatif :`,
        ``,
        `Chambre : ${d.roomName}`,
        `Arrivée : ${fmtDate(d.checkIn, "fr")}`,
        `Départ : ${fmtDate(d.checkOut, "fr")} (${d.nights} nuit${d.nights > 1 ? "s" : ""})`,
        `Voyageurs : ${d.guests}`,
        `Prix du séjour : ${money(d.totalPrice, d.currency)}`,
        `Acompte de 20 % pour confirmer : ${money(d.depositDue, d.currency)}`,
        `Reste à régler à l'arrivée : ${money(balance, d.currency)}`,
        ``,
        `Nous vous écrivons très vite avec les instructions pour l'acompte. Votre réservation est confirmée dès réception de celui-ci.`,
        ...(waDigits ? [``, waLine("Une question ? Écrivez-nous sur WhatsApp")] : []),
        ``,
        `Référence : ${d.reference}`,
        `Dar Banat — ${siteUrl()}`,
      ].join("\n"),
    };
  }
  if (d.locale === "es") {
    return {
      subject: `Tu solicitud de reserva — Dar Banat (ref. ${d.reference})`,
      text: [
        `Hola ${d.guestName},`,
        ``,
        `Gracias por tu solicitud. Aquí tienes el resumen:`,
        ``,
        `Habitación: ${d.roomName}`,
        `Llegada: ${fmtDate(d.checkIn, "es")}`,
        `Salida: ${fmtDate(d.checkOut, "es")} (${d.nights} noche${d.nights > 1 ? "s" : ""})`,
        `Huéspedes: ${d.guests}`,
        `Precio de la estancia: ${money(d.totalPrice, d.currency, "es")}`,
        `Anticipo del 20 % para confirmar: ${money(d.depositDue, d.currency, "es")}`,
        `Resto a pagar a la llegada: ${money(balance, d.currency, "es")}`,
        ``,
        `Te escribiremos muy pronto con las instrucciones para el anticipo. Tu reserva quedará confirmada en cuanto lo recibamos.`,
        ...(waDigits ? [``, waLine("¿Una pregunta? Escríbenos por WhatsApp", ": ")] : []),
        ``,
        `Referencia: ${d.reference}`,
        `Dar Banat — ${siteUrl()}`,
      ].join("\n"),
    };
  }
  return {
    subject: `Your booking request — Dar Banat (ref. ${d.reference})`,
    text: [
      `Hello ${d.guestName},`,
      ``,
      `Thank you for your request. Here is the summary:`,
      ``,
      `Room: ${d.roomName}`,
      `Arrival: ${fmtDate(d.checkIn, "en")}`,
      `Departure: ${fmtDate(d.checkOut, "en")} (${d.nights} night${d.nights > 1 ? "s" : ""})`,
      `Guests: ${d.guests}`,
      `Stay price: ${money(d.totalPrice, d.currency)}`,
      `20% deposit to confirm: ${money(d.depositDue, d.currency)}`,
      `Balance on arrival: ${money(balance, d.currency)}`,
      ``,
      `We will write back very soon with the deposit instructions. Your booking is confirmed once the deposit arrives.`,
      ...(waDigits ? [``, waLine("A question? Message us on WhatsApp", ": ")] : []),
      ``,
      `Reference: ${d.reference}`,
      `Dar Banat — ${siteUrl()}`,
    ].join("\n"),
  };
}

export function bookingHouseEmail(d: BookingEmailData) {
  return {
    subject: `Nouvelle demande de réservation — ${d.roomName} — réf. ${d.reference}`,
    text: [
      `Nouvelle demande de réservation sur le site.`,
      ``,
      `Chambre : ${d.roomName}`,
      `Arrivée : ${fmtDate(d.checkIn, "fr")} · Départ : ${fmtDate(d.checkOut, "fr")} (${d.nights} nuits)`,
      `Voyageurs : ${d.guests}`,
      `Total : ${money(d.totalPrice, d.currency)} · Acompte 20 % : ${money(d.depositDue, d.currency)}`,
      ``,
      `Client : ${d.guestName} <${d.guestEmail}>${d.guestPhone ? ` · ${d.guestPhone}` : ""}`,
      d.guestPhone.replace(/\D/g, "").length >= 8 ? `WhatsApp client : https://wa.me/${d.guestPhone.replace(/\D/g, "")}` : ``,
      d.notes ? `Demandes : ${d.notes}` : ``,
      ``,
      `Confirmer ou annuler : ${siteUrl()}/admin/bookings`,
    ]
      .filter((l) => l !== undefined)
      .join("\n"),
  };
}

export async function sendBookingEmails(d: BookingEmailData) {
  let data = d;
  if (!data.houseWhatsapp) {
    try {
      const { getSettings } = await import("@/lib/settings");
      const settings = await getSettings();
      data = { ...d, houseWhatsapp: settings.whatsapp || settings.phone };
    } catch {
      // Settings unavailable: emails still go out without the WhatsApp line.
    }
  }
  const guest = bookingGuestEmail(data);
  const house = bookingHouseEmail(data);
  await sendMail(data.guestEmail, guest.subject, guest.text, await houseNotifyEmail());
  await sendMail(await houseNotifyEmail(), house.subject, house.text);
}

export async function sendContactNotification(m: { name: string; email: string; phone?: string | null; body: string; locale: string }) {
  const subject = `Nouveau message — ${m.name}`;
  const text = [
    `Nouveau message depuis le formulaire de contact (${m.locale.toUpperCase()}).`,
    ``,
    `Nom : ${m.name}`,
    `E-mail : ${m.email}${m.phone ? ` · Téléphone : ${m.phone}` : ""}`,
    ``,
    m.body,
    ``,
    `Lire et répondre : ${siteUrl()}/admin/messages`,
  ].join("\n");
  await sendMail(await houseNotifyEmail(), subject, text);
}
