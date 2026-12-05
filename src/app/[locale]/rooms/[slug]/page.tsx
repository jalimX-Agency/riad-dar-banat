import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { JsonLd } from "@/components/site/JsonLd";
import { formatPrice } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { localePath } from "@/i18n/routing";
import { getRoom, getRooms } from "@/lib/rooms";
import { pageMetadata } from "@/lib/seo";
import { getSettings, houseRules } from "@/lib/settings";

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

// TODO: booking widget with dates and availability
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
  const meta = [
    room.floor >= 0 ? t(`floor.${room.floor}`) : "",
    room.view,
    t("guests", { count: room.maxAdults }),
    room.sizeM2 ? t("size", { size: room.sizeM2 }) : "",
    room.breakfastIncluded ? t("breakfast") : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const gallery = room.images.length > 0 ? room.images : room.cover ? [room.cover] : [];
  const hotelRoom = {
    "@context": "https://schema.org",
    "@type": "HotelRoom",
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
  return (
    <article className="wrap pb-24 pt-32">
      <JsonLd data={hotelRoom} />
      <Link href="/rooms" className="db-btn db-btn--text">
        {tRoom("back")}
      </Link>
      <h1 className="mt-6 text-display-l">{room.name}</h1>
      <p className="mt-3 font-semibold text-accent-text">{meta}</p>
      {room.tagline && <p className="mt-6 max-w-[60ch] text-lead">{room.tagline}</p>}
      {gallery.length > 0 && (
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {gallery.map((src, i) => (
            <Image
              key={src}
              src={src}
              alt={`${room.name} — ${i + 1}`}
              width={828}
              height={787}
              sizes="(min-width: 768px) 33vw, 100vw"
              priority={i === 0}
              className={i === 0 ? "db-arch md:col-span-2" : "db-arch"}
            />
          ))}
        </div>
      )}
      {room.description && <p className="mt-10 max-w-[68ch]">{room.description}</p>}
      {room.beds && <p className="mt-6 max-w-[68ch]">{room.beds}</p>}
      {room.amenities.length > 0 && (
        <div className="mt-10">
          <h2 className="text-display-m">{tRoom("amenities")}</h2>
          <ul className="mt-6 grid max-w-[68ch] gap-3 sm:grid-cols-2">
            {room.amenities.map((key) => (
              <li key={key} className="flex gap-3">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-gold-500" />
                <span>{tAmenities.has(key) ? tAmenities(key) : key}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-12 flex flex-wrap items-center gap-6">
        <p className="text-xl">
          <strong className="font-semibold text-accent-text tabular-nums">{formatPrice(room.basePrice, room.currency, locale)}</strong> {t("perNight")}
          {room.extraGuestPrice ? (
            <> · {t("priceForGuests", { price: formatPrice(room.basePrice + room.extraGuestPrice, room.currency, locale), count: room.maxAdults })}</>
          ) : null}
          {room.breakfastIncluded && <> · {t("breakfast")}</>}
        </p>
        <Link href={`/book?room=${room.slug}`} className="db-btn db-btn--main">
          {tRoom("book")}
        </Link>
      </div>
      <div className="mt-12 max-w-[68ch]">
        <h2 className="text-display-m">{tRoom("houseRules")}</h2>
        <ul className="mt-6 grid gap-3">
          <li className="flex gap-3">
            <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-gold-500" />
            <span>{tRoom("checkInOut", { in: settings.checkInTime, out: settings.checkOutTime })}</span>
          </li>
          {rules.map((rule) => (
            <li key={rule} className="flex gap-3">
              <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-gold-500" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
