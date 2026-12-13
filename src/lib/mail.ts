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


const EMAIL_LOGO = "https://media.riaddarbanat.com/brand/logo/email-logo-gold.png";

const EMAIL_STRINGS: Record<string, { tagline: string; whatsappCta: string }> = {
  fr: { tagline: "Maison d'hôtes — Médina de Marrakech", whatsappCta: "Écrire sur WhatsApp" },
  en: { tagline: "Guest house — Marrakech Medina", whatsappCta: "Message us on WhatsApp" },
  es: { tagline: "Casa de huéspedes — Medina de Marrakech", whatsappCta: "Escríbenos por WhatsApp" },
};

// Lines that only repeat what the HTML signature already shows. They stay in
// the plain-text version, but are dropped from the HTML body to avoid a
// duplicated name/address block right above the signature.
const SIGN_OFF_LINE =
  /^(Riad Dar Banat|Dar Banat)( —.*)?$|^24 Derb Chorafa.*$|^\+212 6[\d\s-]*$|^info@riaddarbanat\.com$|^Dar Banat — https?:\/\/.*$/;

export function brandedHtml(subject: string, text: string, locale = "fr"): string {
  const strings = EMAIL_STRINGS[locale] ?? EMAIL_STRINGS.fr;
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const linkify = (v: string) => {
    const anchors: string[] = [];
    let out = esc(v).replace(/https:\/\/wa\.me\/(\d+) \(([^)]+)\)/g, (_m, digits: string, label: string) => {
      anchors.push(`<a href="https://wa.me/${digits}" style="color:#b07d1e;font-weight:bold;text-decoration:none;">${label}</a>`);
      return `\u0001${anchors.length - 1}\u0001`;
    });
    out = out.replace(/https?:\/\/[^\s<]+/g, (url) => `<a href="${url}" style="color:#b07d1e;font-weight:bold;">${url}</a>`);
    return out.replace(/\u0001(\d+)\u0001/g, (_m, i: string) => anchors[Number(i)]);
  };

  // "Label : https://…/reservation/<id>/<token>" becomes the gold button,
  // in place; the e-mail then carries no WhatsApp button.
  const BOOKING_LINK = /^(.{2,60}?)\s?:\s(https?:\/\/\S+\/reservation\/\S+)$/;
  const hasBookingLink = text.split("\n").some((line) => BOOKING_LINK.test(line.trim()));
  const button = (href: string, label: string) =>
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;"><tr><td style="background:#d9a03a;border-radius:999px;"><a href="${href}" style="display:inline-block;padding:11px 22px;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;color:#173d2c;text-decoration:none;">${esc(label)}</a></td></tr></table>`;
  const waDigits = hasBookingLink ? undefined : text.match(/wa\.me\/(\d+)/)?.[1];

  const blocks = text
    .split(/\n{2,}/)
    .map((block) =>
      block
        .split("\n")
        .filter((line) => !SIGN_OFF_LINE.test(line.trim()))
        // The WhatsApp call-to-action button below carries this line in HTML.
        .filter((line) => !(waDigits && /^\s*WhatsApp[^:]*:/i.test(line)))
        .join("\n")
        .trim(),
    )
    .filter((block) => block.length > 0);

  const detailRow = (line: string) => {
    const m = line.match(/^([^:]{2,40}?)\s*:\s*(.+)$/);
    // Sentence lines like "Bonne nouvelle : votre réservation est confirmée."
    // are prose, not recap rows.
    if (!m || m[2].trim().endsWith(".")) return null;
    return `<tr><td style="padding:5px 14px 5px 0;font-family:Arial,sans-serif;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#6b5a33;vertical-align:top;white-space:nowrap;">${esc(m[1].trim())}</td><td style="padding:5px 0;font-size:15px;color:#173d2c;vertical-align:top;">${linkify(m[2].trim())}</td></tr>`;
  };

  // Render each block line by line: a run of 3+ "Label : value" lines (the
  // booking recap) becomes a details box, everything else stays a paragraph.
  const renderBlock = (block: string) => {
    const out: string[] = [];
    let prose: string[] = [];
    let run: { line: string; row: string }[] = [];
    const flushProse = () => {
      if (prose.length) out.push(`<p style="margin:0 0 14px;line-height:1.65;color:#24352b;font-size:15px;">${prose.map(linkify).join("<br>")}</p>`);
      prose = [];
    };
    const flushRun = () => {
      if (run.length >= 3) {
        flushProse();
        out.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#faf3df;border:1px solid #e4d5ae;border-radius:12px;"><tr><td style="padding:14px 18px;"><table role="presentation" cellpadding="0" cellspacing="0">${run.map((r) => r.row).join("")}</table></td></tr></table>`);
      } else if (run.length) {
        // Short label runs stay readable as plain lines.
        prose.push(...run.map((r) => r.line));
      }
      run = [];
    };
    for (const line of block.split("\n")) {
      const link = line.trim().match(BOOKING_LINK);
      if (link) {
        flushRun();
        flushProse();
        out.push(button(link[2], link[1]));
        continue;
      }
      const row = detailRow(line);
      if (row) run.push({ line, row });
      else {
        flushRun();
        prose.push(line);
      }
    }
    flushRun();
    flushProse();
    return out.join("");
  };

  const paras = blocks.map(renderBlock).join("");
  const cta = waDigits ? button(`https://wa.me/${waDigits}`, strings.whatsappCta) : "";

  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  @media only screen and (max-width:480px){
    .pad{padding-left:18px!important;padding-right:18px!important;}
    .sig-logo,.sig-text{display:block!important;width:100%!important;}
    .sig-logo{border-right:none!important;border-bottom:3px solid #d9a03a;padding:0 0 12px!important;}
    .sig-text{padding:12px 0 0!important;}
    h1{font-size:19px!important;}
  }
  </style></head><body style="margin:0;background:#f3ecdd;padding:24px 12px;font-family:Georgia,'Times New Roman',serif;">
  <div style="display:none;max-height:0;overflow:hidden;">${esc(subject)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffdf7;border-radius:18px;overflow:hidden;border:1px solid #e4d5ae;">
    <tr><td class="pad" style="background:#173d2c;padding:22px 28px;border-bottom:3px solid #d9a03a;">
      <img src="${EMAIL_LOGO}" alt="Riad Dar Banat" width="220" style="display:block;max-width:100%;">
    </td></tr>
    <tr><td class="pad" style="padding:26px 28px 8px;">
      <h1 style="margin:0 0 16px;font-size:21px;color:#173d2c;font-weight:normal;">${esc(subject)}</h1>
      ${paras}
      ${cta}
    </td></tr>
    <tr><td class="pad" style="padding:10px 28px 26px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td class="sig-logo" style="padding-right:16px;border-right:3px solid #d9a03a;vertical-align:middle;"><img src="${EMAIL_LOGO}" alt="Dar Banat" width="150" style="display:block;max-width:100%;"></td>
        <td class="sig-text" style="padding-left:16px;font-family:Arial,sans-serif;font-size:13px;color:#24352b;line-height:1.7;vertical-align:middle;">
          <strong style="letter-spacing:.06em;">RIAD DAR BANAT</strong><br>
          <em style="color:#6b5a33;">${strings.tagline}</em><br>
          +212 657-088732 · +212 660-675718<br>
          <a href="mailto:info@riaddarbanat.com" style="color:#173d2c;">info@riaddarbanat.com</a><br>
          <a href="https://riaddarbanat.com" style="color:#b07d1e;font-weight:bold;">riaddarbanat.com</a><br>
          24 Derb Chorafa, Arset Loughzail, Marrakech
        </td>
      </tr></table>
    </td></tr>
  </table>
  </td></tr></table></body></html>`;
}

export type MailResult = { ok: boolean; reason: string };

/**
 * Where a guest's "Reply" lands when the sender gave none: the house contact address
 * (admin settings), so no e-mail ever goes out without a working reply address.
 */
async function defaultReplyTo(): Promise<string> {
  try {
    const { getSettings } = await import("@/lib/settings");
    const settings = await getSettings();
    return settings.email || settings.notifyEmail || houseEmail();
  } catch {
    return houseEmail();
  }
}

export async function sendMailDetailed(to: string, subject: string, text: string, replyTo?: string, locale = "fr"): Promise<MailResult> {
  if (!to) return { ok: false, reason: "no-address" };
  if (!mailConfigured()) return { ok: false, reason: "not-configured" };
  replyTo ||= await defaultReplyTo();
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text, html: brandedHtml(subject, text, locale), ...(replyTo ? { reply_to: replyTo } : {}) }),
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

export async function sendMail(to: string, subject: string, text: string, replyTo?: string, locale = "fr"): Promise<boolean> {
  if (!to) return false;
  if (!mailConfigured()) {
    console.info(`[mail:skipped] to=${to} subject="${subject}" (RESEND_API_KEY/MAIL_FROM not set)`);
    return false;
  }
  replyTo ||= await defaultReplyTo();
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text, html: brandedHtml(subject, text, locale), ...(replyTo ? { reply_to: replyTo } : {}) }),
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
  /** The guest's private booking page (status, deposit, proof upload). */
  link?: string;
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
    if (d.locale === "en") return { subject: `Your booking is confirmed — Dar Banat (ref. ${d.reference})`, text: [`Hello ${d.guestName},`, ``, `Good news: your booking is confirmed.`, ``, `${d.roomName.includes(" + ") ? "Rooms" : "Room"}: ${d.roomName}`, `Dates: ${dates} (${d.nights} night${d.nights > 1 ? "s" : ""})`, `Guests: ${d.guests}`, `Stay price: ${money(d.totalPrice, d.currency)}`, `${depositPct(d)}% deposit: ${money(d.depositDue, d.currency)}`, `Balance on arrival: ${money(d.totalPrice - d.depositDue, d.currency)}`, ``, `Check-in from 13:00, check-out by 12:00. Breakfast is included.`, linkLine(d), wa ? `WhatsApp: ${wa}` : ``, ``, `We look forward to welcoming you.`, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Marrakech Medina`].filter((l) => l !== "").join("\n") };
    if (d.locale === "es") return { subject: `Su reserva está confirmada — Dar Banat (ref. ${d.reference})`, text: [`Hola ${d.guestName}:`, ``, `Buenas noticias: su reserva está confirmada.`, ``, `${d.roomName.includes(" + ") ? "Habitaciones" : "Habitación"}: ${d.roomName}`, `Fechas: ${dates} (${d.nights} noche${d.nights > 1 ? "s" : ""})`, `Huéspedes: ${d.guests}`, `Precio de la estancia: ${money(d.totalPrice, d.currency, "es")}`, `Depósito del ${depositPct(d)}%: ${money(d.depositDue, d.currency, "es")}`, `Resto a la llegada: ${money(d.totalPrice - d.depositDue, d.currency, "es")}`, ``, `Entrada desde las 13:00, salida hasta las 12:00. Desayuno incluido.`, linkLine(d), wa ? `WhatsApp: ${wa}` : ``, ``, `Le esperamos con ilusión.`, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Medina de Marrakech`].filter((l) => l !== "").join("\n") };
    return { subject: `Votre réservation est confirmée — Dar Banat (réf. ${d.reference})`, text: [`Bonjour ${d.guestName},`, ``, `Bonne nouvelle : votre réservation est confirmée.`, ``, `${d.roomName.includes(" + ") ? "Chambres" : "Chambre"} : ${d.roomName}`, `Dates : ${dates} (${d.nights} nuit${d.nights > 1 ? "s" : ""})`, `Voyageurs : ${d.guests}`, `Prix du séjour : ${money(d.totalPrice, d.currency)}`, `Acompte de ${depositPct(d)} % : ${money(d.depositDue, d.currency)}`, `Reste à l'arrivée : ${money(d.totalPrice - d.depositDue, d.currency)}`, ``, `Arrivée à partir de 13 h, départ avant 12 h. Petit déjeuner inclus.`, linkLine(d), wa ? `WhatsApp : ${wa}` : ``, ``, `Au plaisir de vous accueillir.`, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Médina, Marrakech`].filter((l) => l !== "").join("\n") };
  }
  if (d.locale === "en") return { subject: `Your booking request — Dar Banat (ref. ${d.reference})`, text: [`Hello ${d.guestName},`, ``, `We are sorry: we cannot confirm your booking request for ${dates} (${d.roomName}).`, ``, `Please contact us and we will gladly look for other dates.`, linkLine(d), wa ? `WhatsApp: ${wa}` : ``, ``, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Marrakech Medina`].filter((l) => l !== "").join("\n") };
  if (d.locale === "es") return { subject: `Su solicitud de reserva — Dar Banat (ref. ${d.reference})`, text: [`Hola ${d.guestName}:`, ``, `Lo sentimos: no podemos confirmar su solicitud para ${dates} (${d.roomName}).`, ``, `Escríbanos y buscaremos otras fechas con gusto.`, linkLine(d), wa ? `WhatsApp: ${wa}` : ``, ``, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Medina de Marrakech`].filter((l) => l !== "").join("\n") };
  return { subject: `Votre demande de réservation — Dar Banat (réf. ${d.reference})`, text: [`Bonjour ${d.guestName},`, ``, `Nous sommes désolés : nous ne pouvons pas confirmer votre demande pour ${dates} (${d.roomName}).`, ``, `Écrivez-nous et nous chercherons d'autres dates avec plaisir.`, linkLine(d), wa ? `WhatsApp : ${wa}` : ``, ``, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Médina, Marrakech`].filter((l) => l !== "").join("\n") };
}

/** "Your booking online: <url>" line, in the guest's language. */
function linkLine(d: BookingEmailData, kind: "follow" | "proof" = "follow"): string {
  if (!d.link) return "";
  const L = {
    fr: { follow: "Voir ma réservation", proof: "Envoyer la preuve du virement" },
    en: { follow: "View my booking", proof: "Send the proof of transfer" },
    es: { follow: "Ver mi reserva", proof: "Enviar el justificante" },
  }[d.locale === "en" || d.locale === "es" ? d.locale : "fr"];
  return `${L[kind]}${d.locale === "fr" ? " :" : ":"} ${d.link}`;
}

export type BankDetails = { bankName: string; bankHolder: string; bankIban: string; bankSwift: string; noteFr: string; noteEn: string; noteEs: string; deadlineHours?: number };

function depositPct(d: BookingEmailData): number {
  return d.totalPrice > 0 ? Math.round((d.depositDue / d.totalPrice) * 100) : 20;
}

export function depositRequestEmail(d: BookingEmailData, bank: BankDetails) {
  const waDigits = (d.houseWhatsapp ?? "").replace(/\D/g, "");
  const wa = waDigits ? `https://wa.me/${waDigits} (${d.houseWhatsapp})` : "";
  const dates = `${fmtDate(d.checkIn, d.locale)} → ${fmtDate(d.checkOut, d.locale)}`;
  const bankLines = (labels: { bank: string; holder: string; ref: string }) => [
    bank.bankName ? `${labels.bank} ${bank.bankName}` : "",
    bank.bankHolder ? `${labels.holder} ${bank.bankHolder}` : "",
    `IBAN : ${bank.bankIban}`,
    bank.bankSwift ? `SWIFT/BIC : ${bank.bankSwift}` : "",
    `${labels.ref} ${d.reference}`,
  ].filter((l) => l !== "");
  const pct = depositPct(d);
  const deadlineEn = bank.deadlineHours ? `Please make the transfer within ${bank.deadlineHours} hours; after that, the room may be released.` : "";
  const deadlineEs = bank.deadlineHours ? `Realice la transferencia en un plazo de ${bank.deadlineHours} horas; pasado ese plazo, la habitación podrá liberarse.` : "";
  const deadlineFr = bank.deadlineHours ? `Merci d'effectuer le virement sous ${bank.deadlineHours} h ; passé ce délai, la chambre pourra être libérée.` : "";
  if (d.locale === "en") return { subject: `Deposit for your booking — Dar Banat (ref. ${d.reference})`, text: [`Hello ${d.guestName},`, ``, `To hold your room (${d.roomName}, ${dates}), please transfer the ${pct}% deposit of ${money(d.depositDue, d.currency)}. The balance of ${money(d.totalPrice - d.depositDue, d.currency)} is paid on arrival.`, deadlineEn, ``, ...bankLines({ bank: "Bank:", holder: "Account holder:", ref: "Payment reference:" }), ``, bank.noteEn || (d.link ? `Once the transfer is sent, upload the proof on your booking page and we will confirm your booking.` : `Once the transfer is sent, reply to this e-mail with the proof and we will confirm your booking.`), linkLine(d, "proof"), wa ? `WhatsApp: ${wa}` : ``, ``, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Marrakech Medina`].filter((l) => l !== "").join("\n") };
  if (d.locale === "es") return { subject: `Depósito de su reserva — Dar Banat (ref. ${d.reference})`, text: [`Hola ${d.guestName}:`, ``, `Para guardar su habitación (${d.roomName}, ${dates}), transfiera el depósito del ${pct}%: ${money(d.depositDue, d.currency, "es")}. El resto, ${money(d.totalPrice - d.depositDue, d.currency, "es")}, se paga a la llegada.`, deadlineEs, ``, ...bankLines({ bank: "Banco:", holder: "Titular:", ref: "Referencia del pago:" }), ``, bank.noteEs || (d.link ? `Una vez enviada la transferencia, suba el justificante en su página de reserva y confirmaremos su reserva.` : `Una vez enviada la transferencia, responda a este e-mail con el justificante y confirmaremos su reserva.`), linkLine(d, "proof"), wa ? `WhatsApp: ${wa}` : ``, ``, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Medina de Marrakech`].filter((l) => l !== "").join("\n") };
  return { subject: `Acompte de votre réservation — Dar Banat (réf. ${d.reference})`, text: [`Bonjour ${d.guestName},`, ``, `Pour garder votre chambre (${d.roomName}, ${dates}), merci de virer l'acompte de ${pct} % : ${money(d.depositDue, d.currency)}. Le reste, ${money(d.totalPrice - d.depositDue, d.currency)}, se paie à l'arrivée.`, deadlineFr, ``, ...bankLines({ bank: "Banque :", holder: "Titulaire :", ref: "Motif du virement :" }), ``, bank.noteFr || (d.link ? `Une fois le virement envoyé, déposez la preuve sur votre page de réservation et nous confirmerons votre réservation.` : `Une fois le virement envoyé, répondez à cet e-mail avec la preuve et nous confirmerons votre réservation.`), linkLine(d, "proof"), wa ? `WhatsApp : ${wa}` : ``, ``, `Riad Dar Banat — 24 Derb Chorafa, Arset Loughzail, Médina, Marrakech`].filter((l) => l !== "").join("\n") };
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
        `${d.roomName.includes(" + ") ? "Chambres" : "Chambre"} : ${d.roomName}`,
        `Arrivée : ${fmtDate(d.checkIn, "fr")}`,
        `Départ : ${fmtDate(d.checkOut, "fr")} (${d.nights} nuit${d.nights > 1 ? "s" : ""})`,
        `Voyageurs : ${d.guests}`,
        `Prix du séjour : ${money(d.totalPrice, d.currency)}`,
        `Acompte de ${depositPct(d)} % pour confirmer : ${money(d.depositDue, d.currency)}`,
        `Reste à régler à l'arrivée : ${money(balance, d.currency)}`,
        ``,
        `Nous vous écrivons très vite avec les instructions pour l'acompte. Votre réservation est confirmée dès réception de celui-ci.`,
        ...(waDigits ? [``, waLine("Une question ? Écrivez-nous sur WhatsApp")] : []),
        ``,
        ...(d.link ? [linkLine(d), ``] : []),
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
        `${d.roomName.includes(" + ") ? "Habitaciones" : "Habitación"}: ${d.roomName}`,
        `Llegada: ${fmtDate(d.checkIn, "es")}`,
        `Salida: ${fmtDate(d.checkOut, "es")} (${d.nights} noche${d.nights > 1 ? "s" : ""})`,
        `Huéspedes: ${d.guests}`,
        `Precio de la estancia: ${money(d.totalPrice, d.currency, "es")}`,
        `Anticipo del ${depositPct(d)} % para confirmar: ${money(d.depositDue, d.currency, "es")}`,
        `Resto a pagar a la llegada: ${money(balance, d.currency, "es")}`,
        ``,
        `Te escribiremos muy pronto con las instrucciones para el anticipo. Tu reserva quedará confirmada en cuanto lo recibamos.`,
        ...(waDigits ? [``, waLine("¿Una pregunta? Escríbenos por WhatsApp", ": ")] : []),
        ``,
        ...(d.link ? [linkLine(d), ``] : []),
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
      `${d.roomName.includes(" + ") ? "Rooms" : "Room"}: ${d.roomName}`,
      `Arrival: ${fmtDate(d.checkIn, "en")}`,
      `Departure: ${fmtDate(d.checkOut, "en")} (${d.nights} night${d.nights > 1 ? "s" : ""})`,
      `Guests: ${d.guests}`,
      `Stay price: ${money(d.totalPrice, d.currency)}`,
      `${depositPct(d)}% deposit to confirm: ${money(d.depositDue, d.currency)}`,
      `Balance on arrival: ${money(balance, d.currency)}`,
      ``,
      `We will write back very soon with the deposit instructions. Your booking is confirmed once the deposit arrives.`,
      ...(waDigits ? [``, waLine("A question? Message us on WhatsApp", ": ")] : []),
      ``,
      ...(d.link ? [linkLine(d), ``] : []),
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
      `${d.roomName.includes(" + ") ? "Chambres" : "Chambre"} : ${d.roomName}`,
      `Arrivée : ${fmtDate(d.checkIn, "fr")} · Départ : ${fmtDate(d.checkOut, "fr")} (${d.nights} nuits)`,
      `Voyageurs : ${d.guests}`,
      `Total : ${money(d.totalPrice, d.currency)} · Acompte ${depositPct(d)} % : ${money(d.depositDue, d.currency)}`,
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
  await sendMail(data.guestEmail, guest.subject, guest.text, await houseNotifyEmail(), data.locale);
  await sendMail(await houseNotifyEmail(), house.subject, house.text, data.guestEmail);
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
  await sendMail(await houseNotifyEmail(), subject, text, m.email);
}
