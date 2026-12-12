import { getTranslations } from "next-intl/server";
import { formatPrice } from "@/lib/format";
import { getRooms } from "@/lib/rooms";
import { getSettings } from "@/lib/settings";

export type FaqItem = { q: string; a: string };

/**
 * The questions guests ask, answered only from what the admin holds (times, rooms, prices, deposit,
 * address, phone). An answer whose fact is missing is left out, never guessed.
 * Shown on the contact page, sent as FAQPage data and in llms.txt.
 */
export async function getFaq(locale: string): Promise<FaqItem[]> {
  const [t, settings, rooms] = await Promise.all([getTranslations({ locale, namespace: "faq" }), getSettings(), getRooms(locale)]);
  const item = (key: string, values: Record<string, string | number> = {}): FaqItem => ({ q: t(`q.${key}.0`), a: t(`q.${key}.1`, values) });
  const address = locale === "en" ? settings.addressEn : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr;
  const prices = rooms.map((r) => r.basePrice);
  const currency = rooms[0]?.currency ?? "EUR";
  const phone = settings.whatsapp || settings.phone;

  const out: FaqItem[] = [];
  if (settings.checkInTime && settings.checkOutTime) out.push(item("times", { in: settings.checkInTime, out: settings.checkOutTime }));
  out.push(item("breakfast"));
  if (rooms.length)
    out.push(item("rooms", { count: rooms.length, min: formatPrice(Math.min(...prices), currency, locale), max: formatPrice(Math.max(...prices), currency, locale) }));
  if (settings.depositRate > 0) out.push(item("deposit", { pct: Math.round(settings.depositRate * 100) }));
  if (rooms.some((r) => (r.sizeM2 ?? 0) >= 30 && r.maxAdults >= 3)) out.push(item("family"));
  if (address) out.push(item("where", { address }));
  if (settings.bookingUrl) out.push(item("booking"));
  if (phone) out.push(item("contact", { phone }));
  return out;
}

export const faqJsonLd = (items: FaqItem[], locale: string) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: locale,
  mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
});
