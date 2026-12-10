import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BookingBar } from "@/components/site/BookingBar";
import { Reveal } from "@/components/site/Reveal";
import { RoomsFilter } from "@/components/site/RoomsFilter";
import { formatPrice } from "@/lib/format";
import { getRooms } from "@/lib/rooms";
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

// Cached page (ISR): dates in the URL are read in the browser and checked through /api/availability
export const revalidate = 86400;

export default async function RoomsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, rooms] = await Promise.all([getTranslations("rooms"), getRooms(locale)]);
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
      <Suspense fallback={<RoomsFilter rooms={rooms} locale={locale} />}>
        <RoomsFilter rooms={rooms} locale={locale} readDates />
      </Suspense>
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
