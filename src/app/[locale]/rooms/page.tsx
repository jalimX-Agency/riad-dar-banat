import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BookingBar } from "@/components/site/BookingBar";
import { RoomsFilter } from "@/components/site/RoomsFilter";
import { LineIcon } from "@/components/site/LineIcon";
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
      <article className="db-buyout-row">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("gallery/patio-04.webp")} alt={t("buyout.rowTitle")} loading="lazy" />
        <div>
          <h2>{t("buyout.rowTitle")}</h2>
          <div className="db-buyout-row-sub">{t("buyout.rowSub")}<br />{t("buyout.rowSize")}</div>
          <ul className="db-buyout-row-checks">
            {(t.raw("buyout.items") as { icon: string; text: string }[]).map((item) => (
              <li key={item.text}>{item.text}</li>
            ))}
          </ul>
        </div>
        <div className="db-buyout-row-guests"><LineIcon name="guests" size={24} /> 16</div>
        <div className="db-buyout-row-price">{t("buyout.price")}<small>{t("buyout.perNight")}</small></div>
        <div className="db-buyout-row-bottom">
          <ul className="db-buyout-row-terms">
            {(t.raw("buyout.terms") as string[]).map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
          <div className="db-buyout-row-btns">
            <Link className="db-buyout-row-btn" href="/contact">{t("buyout.reserve")}</Link>
            <Link className="db-buyout-row-link" href="/contact">{t("buyout.concierge")}</Link>
          </div>
        </div>
      </article>
      } suites={<>
      <div id="db-rooms-bar">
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
