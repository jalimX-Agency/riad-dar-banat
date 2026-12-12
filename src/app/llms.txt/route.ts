import { localePath } from "@/i18n/routing";
import { getFaq } from "@/lib/faq";
import { formatPrice } from "@/lib/format";
import { getRooms } from "@/lib/rooms";
import { getSettings } from "@/lib/settings";
import { getPosts } from "@/content/blog";

export const revalidate = 86400;

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** llms.txt: a plain summary of the riad for AI answer engines, built from the admin's own data. */
export async function GET() {
  const [settings, rooms, faq] = await Promise.all([getSettings(), getRooms("en"), getFaq("en")]);
  const url = (p: string, l = "en") => `${base}${localePath(l, p)}`;
  const lines = [
    "# Riad Dar Banat",
    "",
    `> Family-run guesthouse (riad) in the medina of Marrakech, Morocco: ${rooms.length} rooms around a courtyard, breakfast included, roof terrace, direct booking.`,
    "",
    `- Address: ${[settings.addressEn || settings.addressFr, /marrakech/i.test(settings.addressEn || settings.addressFr) ? "" : "Marrakech"].filter(Boolean).join(", ")}, Morocco`,
    settings.phone ? `- Phone / WhatsApp: ${[settings.phone, settings.phone2].filter(Boolean).join(", ")}` : "",
    settings.email ? `- E-mail: ${settings.email}` : "",
    `- Check-in from ${settings.checkInTime}, check-out until ${settings.checkOutTime}`,
    settings.depositRate ? `- Booking: ${Math.round(settings.depositRate * 100)}% deposit to confirm, the rest on arrival` : "",
    Number(settings.reviewScore.replace(",", ".")) > 0 && settings.reviewCount ? `- Guest score on Booking.com: ${settings.reviewScore}/10 from ${settings.reviewCount} reviews` : "",
    "- Languages of the site: French (default), English, Spanish",
    "",
    "## Rooms",
    ...rooms.map((r) => `- [${r.name}](${url(`/rooms/${r.slug}`)}): ${r.sizeM2 ? `${r.sizeM2} m², ` : ""}up to ${r.maxAdults} guests, from ${formatPrice(r.basePrice, r.currency, "en")} a night, breakfast included`),
    "",
    "## Pages",
    `- [Home](${url("")}) · [Rooms](${url("/rooms")}) · [The riad](${url("/riad")}) · [Restaurant](${url("/restaurant")}) · [Gallery](${url("/gallery")}) · [Our story](${url("/story")}) · [Journal](${url("/blog")}) · [Contact](${url("/contact")}) · [Book](${url("/book")})`,
    `- French: ${url("", "fr")} · Spanish: ${url("", "es")}`,
    "",
    "## Frequently asked questions",
    ...faq.flatMap((f) => [`### ${f.q}`, f.a, ""]),
    "## Journal",
    ...getPosts("en").map((p) => `- [${p.title}](${url(`/blog/${p.slug}`)}): ${p.description}`),
  ];
  return new Response(lines.filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n") + "\n", {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
