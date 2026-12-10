import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BookingBar } from "@/components/site/BookingBar";
import { Reveal } from "@/components/site/Reveal";
import { RoomsFilter } from "@/components/site/RoomsFilter";
import { formatPrice } from "@/lib/format";
import { getRooms } from "@/lib/rooms";
import { getAvailability } from "@/lib/booking";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [t, rooms] = await Promise.all([getTranslations({ locale, namespace: "rooms" }), getRooms(locale)]);
  const prices = rooms.map((r) => r.basePrice);
  const description =
    prices.length > 0
      ? t("descriptionRange", {
          count: rooms.length,
          min: formatPrice(Math.min(...prices), rooms[0].currency, locale),
          max: formatPrice(Math.max(...prices), rooms[0].currency, locale),
        })
      : t("description");
  return pageMetadata({ locale, path: "/rooms", title: t("title"), description });
}

// TODO: one large card and two small, never equal cards; booking bar with dates on top
export default async function RoomsPage({ params, searchParams }: Props & { searchParams: Promise<{ checkIn?: string; checkOut?: string; guests?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, rooms, sp] = await Promise.all([getTranslations("rooms"), getRooms(locale), searchParams]);
  let stay = null;
  if (sp.checkIn && sp.checkOut) {
    const guests = Math.min(6, Math.max(1, Number(sp.guests) || 2));
    const av = await getAvailability(locale, { checkIn: sp.checkIn, checkOut: sp.checkOut, guests });
    if (av.ok) {
      stay = {
        checkIn: sp.checkIn,
        checkOut: sp.checkOut,
        guests,
        nights: av.nights,
        available: Object.fromEntries(av.rooms.map((r) => [r.slug, { available: r.available, totalPrice: r.totalPrice, depositDue: r.depositDue }])),
      };
    }
  }
  const rules = t.raw("rules") as string[];
  return (
    <section className="wrap pb-24 pt-36">
      <Reveal>
        <h1 className="text-display-l">{t("title")}</h1>
        <p className="mt-6 max-w-[60ch] text-lead text-ink-muted">{t("lead")}</p>
      </Reveal>
      <Reveal delay={120}>
        <div className="mt-10" id="db-rooms-bar">
          <Suspense><BookingBar /></Suspense>
        </div>
      </Reveal>
      {rooms.length === 0 && <p className="mt-6 text-ink-muted">{t("empty")}</p>}
      <RoomsFilter rooms={rooms} locale={locale} stay={stay} />
      {rooms.length > 0 && (
        <div className="mt-20 max-w-[68ch]">
          <h2 className="text-display-m">{t("rulesTitle")}</h2>
          <ul className="mt-6 grid gap-3">
            {rules.map((rule) => (
              <li key={rule} className="flex gap-3">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-gold-500" />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
