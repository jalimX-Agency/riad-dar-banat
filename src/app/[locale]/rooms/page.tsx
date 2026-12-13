import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BookingBar } from "@/components/site/BookingBar";
import { RoomsFilter } from "@/components/site/RoomsFilter";
import { RoomsSwitch } from "@/components/site/RoomsSwitch";
import { formatPrice } from "@/lib/format";
import { getRooms } from "@/lib/rooms";
import { getSettings } from "@/lib/settings";
import { pageMetadata } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import { mediaUrl } from "@/lib/media";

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
  const [t, rooms, settings] = await Promise.all([getTranslations("rooms"), getRooms(locale), getSettings()]);
  const terms = { depositPct: Math.round(settings.depositRate * 100), checkInTime: settings.checkInTime };
  // raw list: the deposit share is filled in by hand from the settings
  const rules = (t.raw("rules") as string[]).map((r) => r.replace("{pct}", String(terms.depositPct)));
  return (
    <section className="wrap pb-24 pt-36">
      <h1 className="text-display-l">{t("title")}</h1>
      <p className="mt-6 max-w-[60ch] text-lead text-ink-muted">{t("lead")}</p>
      <RoomsSwitch suitesLabel={t("switchSuites")} buyoutLabel={t("switchBuyout")} buyout={
      <article className="db-buyout2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("gallery/patio-04.webp")} alt={t("buyout.title")} loading="lazy" />
        <div className="db-buyout2-in">
          <div>
            <span className="db-buyout2-badge">{t("buyout.tag")}</span>
            <h2>{t("buyout.title")}</h2>
            <p className="db-buyout2-lead">{t("buyout.lead")}</p>
            <div className="db-buyout2-items">
              {(t.raw("buyout.items") as { icon: string; text: string }[]).map((item) => (
                <div key={item.text}><span aria-hidden>✦</span>{item.text}</div>
              ))}
            </div>
          </div>
          <div className="db-buyout2-bottom">
            <div>
              <div className="db-buyout2-kicker">{t("buyout.allInclusive")}</div>
              <div className="db-buyout2-price">{t("buyout.price")} <small>{t("buyout.perNight")}</small></div>
            </div>
            <div className="db-lux-btns" style={{ justifyContent: "flex-start" }}>
              <Link className="db-lux-btn db-buyout2-gold" href="/contact">{t("buyout.reserve")}</Link>
              <Link className="db-lux-btn db-buyout2-ghost" href="/contact">{t("buyout.concierge")}</Link>
            </div>
          </div>
        </div>
      </article>
      } suites={<>
      <div className="mt-10" id="db-rooms-bar">
        <Suspense>
          <BookingBar />
        </Suspense>
      </div>

      {rooms.length === 0 && <p className="mt-6 text-ink-muted">{t("empty")}</p>}
      <Suspense fallback={<RoomsFilter rooms={rooms} locale={locale} terms={terms} />}>
        <RoomsFilter rooms={rooms} locale={locale} terms={terms} readDates />
      </Suspense>
      {rooms.length > 0 && (
        <div className="dr-rules">
          <h2 className="text-display-m">{t("rulesTitle")}</h2>
          <ul>
            {rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>
      )}
      </>} />
    </section>
  );
}
