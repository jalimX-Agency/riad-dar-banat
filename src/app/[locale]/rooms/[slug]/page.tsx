import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { JsonLd } from "@/components/site/JsonLd";
import Image from "next/image";
import { RoomStickyBar } from "@/components/site/RoomStickyBar";
import { RoomGallery } from "@/components/site/RoomGallery";
import { RoomBookingWidget } from "@/components/site/RoomBookingWidget";
import { formatPrice } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { localePath } from "@/i18n/routing";
import { getRoom, getRooms } from "@/lib/rooms";
import { pageMetadata } from "@/lib/seo";
import { getSettings, houseRules } from "@/lib/settings";
import { GuestReviews, ReviewScore } from "@/components/site/GuestReviews";

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  return (await getRooms(params.locale)).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const room = await getRoom(locale, slug);
  if (!room) return {};
  const description = (room.description || room.tagline).slice(0, 160);
  return pageMetadata({ locale, path: `/rooms/${slug}`, title: room.name, description, imageKey: room.images[0] });
}

// Cached page (ISR): dates in the URL are read by the booking widget in the browser
export const revalidate = 86400;

export default async function RoomPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const room = await getRoom(locale, slug);
  if (!room) notFound();
  const [t, tRoom, tAmenities, settings] = await Promise.all([
    getTranslations("rooms"),
    getTranslations("room"),
    getTranslations("amenities"),
    getSettings(),
  ]);
  const rules = houseRules(settings, locale);
  const gallery = room.images.length > 0 ? room.images : room.cover ? [room.cover] : [];
  const hotelRoom = {
    "@context": "https://schema.org",
    "@type": "HotelRoom",
    containedInPlace: { "@id": `${base}/#riad` },
    name: room.name,
    description: room.description || room.tagline,
    url: `${base}${localePath(locale, `/rooms/${room.slug}`)}`,
    image: gallery.map((k) => `${base}${mediaUrl(k)}`),
    occupancy: { "@type": "QuantitativeValue", maxValue: room.maxAdults, unitText: "guests" },
    ...(room.sizeM2 ? { floorSize: { "@type": "QuantitativeValue", value: room.sizeM2, unitCode: "MTK" } } : {}),
    amenityFeature: room.amenities.filter((a) => tAmenities.has(a)).map((a) => ({ "@type": "LocationFeatureSpecification", name: tAmenities(a) })),
    offers: {
      "@type": "Offer",
      price: room.basePrice,
      priceCurrency: room.currency,
      availability: "https://schema.org/InStock",
      url: `${base}${localePath(locale, "/book")}?room=${room.slug}`,
    },
  };
  const others = (await getRooms(locale)).filter((r) => r.slug !== room.slug);
  const glance = [
    t("guests", { count: room.maxAdults }),
    room.sizeM2 ? t("size", { size: room.sizeM2 }) : "",
    room.floor >= 0 ? t(`floor.${room.floor}`) : "",
    room.view,
    room.breakfastIncluded ? t("breakfast") : "",
  ].filter(Boolean);
  const price = formatPrice(room.basePrice, room.currency, locale);
  const checkInOut = tRoom("checkInOut", { in: settings.checkInTime, out: settings.checkOutTime });
  return (
    <article className="wrap pb-24 pt-32">
      <JsonLd data={hotelRoom} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Riad Dar Banat", item: `${base}${localePath(locale, "")}` },
            { "@type": "ListItem", position: 2, name: tRoom("breadcrumbRooms"), item: `${base}${localePath(locale, "/rooms")}` },
            { "@type": "ListItem", position: 3, name: room.name, item: `${base}${localePath(locale, `/rooms/${room.slug}`)}` },
          ],
        }}
      />
      <div className="drm-layout">
        <div className="drm-main">
          <Link href="/rooms" className="db-btn db-btn--text">
            {tRoom("back")}
          </Link>
          <h1 className="mt-6 text-display-l">{room.name}</h1>
          <p className="drm-facts">{glance.join(" · ")}</p>
          {room.tagline && <p className="mt-4 max-w-[60ch] text-lead">{room.tagline}</p>}

          <RoomGallery images={gallery} name={room.name} closeLabel={tRoom("close")} seeAllLabel={tRoom("seeAllPhotos", { count: gallery.length })} />

          {room.description && <p className="drm-text">{room.description}</p>}
          {room.beds && <p className="drm-text">{room.beds}</p>}

          {room.amenities.length > 0 && (
            <section className="drm-block">
              <h2 className="text-display-m">{tRoom("amenities")}</h2>
              <ul className="drm-list drm-list--two">
                {room.amenities.map((key) => (
                  <li key={key}>{tAmenities.has(key) ? tAmenities(key) : key}</li>
                ))}
              </ul>
            </section>
          )}
          <section className="drm-block">
            <h2 className="text-display-m">{tRoom("houseRules")}</h2>
            <ul className="drm-list">
              <li>{checkInOut}</li>
              {rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </section>
          <GuestReviews settings={settings} locale={locale} className="drm-block" />
        </div>

        <aside className="drm-aside" id="reserver">
          <div className="drm-card">
            <p className="drm-card-price">
              <strong>{price}</strong> {t("perNight")}
            </p>
            <ReviewScore settings={settings} locale={locale} className="mt-2" />
            {(room.extraGuestPrice || room.breakfastIncluded) && (
              <p className="drm-card-note">
                {[room.extraGuestPrice ? t("priceForGuests", { price: formatPrice(room.basePrice + room.extraGuestPrice, room.currency, locale), count: room.maxAdults }) : "", room.breakfastIncluded ? t("breakfast") : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            <Suspense fallback={<RoomBookingWidget slug={room.slug} maxAdults={room.maxAdults} currency={room.currency} />}>
              <RoomBookingWidget slug={room.slug} maxAdults={room.maxAdults} currency={room.currency} readDates />
            </Suspense>
            <p className="drm-card-note">{tRoom("deposit", { pct: Math.round(settings.depositRate * 100) })}</p>
            <p className="drm-card-note">{checkInOut}</p>
          </div>
        </aside>
      </div>

      {others.length > 0 && (
        <section className="drm-others">
          <h2 className="text-display-m">{tRoom("otherRooms")}</h2>
          <ul className="dh-rooms-list mt-8">
            {others.map((r) => (
              <li key={r.id}>
                <Link href={`/rooms/${r.slug}`} className="dh-room-row dh-room-row--thumb">
                  {r.cover && (
                    <span className="dh-room-thumb" aria-hidden="true">
                      <Image src={r.cover} alt="" fill sizes="96px" />
                    </span>
                  )}
                  <span className="dh-room-name">{r.name}</span>
                  <span className="dh-room-meta">{[t("guests", { count: r.maxAdults }), r.sizeM2 ? t("size", { size: r.sizeM2 }) : ""].filter(Boolean).join(" · ")}</span>
                  <span className="dh-room-price">{formatPrice(r.basePrice, r.currency, locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <RoomStickyBar price={price} perNight={t("perNight")} label={tRoom("stickyBook")} target="reserver" />
    </article>
  );
}
