import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import type { RoomView } from "@/lib/rooms";

/**
 * Rooms list row (Berber Towers structure, Dar Banat design):
 * arched photo left, details + amenity pills center, price + CTA right.
 */
export function RoomRow({ room, locale }: { room: RoomView; locale: string }) {
  const t = useTranslations("rooms");
  const tAmenities = useTranslations("amenities");
  const meta = [room.view, t("guests", { count: room.maxAdults }), room.sizeM2 ? t("size", { size: room.sizeM2 }) : "", room.breakfastIncluded ? t("breakfast") : ""]
    .filter(Boolean)
    .join(" · ");
  const pills = room.amenities.filter((a) => tAmenities.has(a)).slice(0, 6);
  const extra = room.amenities.length - pills.length;
  return (
    <article className="db-roomrow">
      <Link href={`/rooms/${room.slug}`} className="db-roomrow-media" aria-label={room.name}>
        {room.cover && (
          <span className="db-roomrow-arch">
            <Image src={room.cover} alt={room.name} fill sizes="(min-width: 900px) 26vw, 100vw" className="object-cover" />
            {room.images.length > 1 && <span className="db-roomrow-badge">1 / {room.images.length}</span>}
          </span>
        )}
      </Link>
      <div className="db-roomrow-body">
        {room.floor >= 0 && <p className="db-roomrow-kicker">{t(`floor.${room.floor}`)}</p>}
        <h3 className="db-roomrow-name">
          <Link href={`/rooms/${room.slug}`}>{room.name}</Link>
        </h3>
        <p className="db-roomrow-meta">{meta}</p>
        {room.beds && <p className="db-roomrow-beds">{room.beds}</p>}
        {pills.length > 0 && (
          <ul className="db-roomrow-pills">
            {pills.map((a) => (
              <li key={a}>{tAmenities(a)}</li>
            ))}
            {extra > 0 && <li aria-hidden="true">+{extra}</li>}
          </ul>
        )}
      </div>
      <div className="db-roomrow-side">
        <p className="db-roomrow-price">
          <span className="db-roomrow-per">{t("perNight")}</span>
          <strong>{formatPrice(room.basePrice, room.currency, locale)}</strong>
          {room.extraGuestPrice ? (
            <span className="db-roomrow-extra">{t("priceForGuests", { price: formatPrice(room.basePrice + room.extraGuestPrice, room.currency, locale), count: room.maxAdults })}</span>
          ) : null}
          {room.breakfastIncluded && <span className="db-roomrow-extra">{t("breakfast")}</span>}
        </p>
        <Link href={`/rooms/${room.slug}`} className="db-roomrow-cta">
          {t("seeRoom")}
        </Link>
      </div>
    </article>
  );
}
