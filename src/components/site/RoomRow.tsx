import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import type { RoomView } from "@/lib/rooms";
import { RoomRowMedia } from "@/components/site/RoomRowMedia";

/**
 * Rooms list row (Berber Towers structure, Dar Banat design):
 * arched photo left, details + amenity pills center, price + CTA right.
 */
export function RoomRow({ room, locale, stay, booked = false }: { room: RoomView; locale: string; stay?: { checkIn: string; checkOut: string; guests: number; nights: number; available: Record<string, { available: boolean; totalPrice: number; depositDue: number }> }; booked?: boolean }) {
  const stayQuery = stay ? `?checkIn=${stay.checkIn}&checkOut=${stay.checkOut}&guests=${stay.guests}` : "";
  const stayInfo = stay?.available[room.slug];
  const t = useTranslations("rooms");
  const tAmenities = useTranslations("amenities");
  const meta = [room.view, t("guests", { count: room.maxAdults }), room.sizeM2 ? t("size", { size: room.sizeM2 }) : "", room.breakfastIncluded ? t("breakfast") : ""]
    .filter(Boolean)
    .join(" · ");
  const pills = room.amenities.filter((a) => tAmenities.has(a)).slice(0, 6);
  const extra = room.amenities.length - pills.length;
  return (
    <article className={booked ? "db-roomrow db-roomrow--booked" : "db-roomrow"}>
      <RoomRowMedia slug={room.slug} name={room.name} images={room.images} />
      <div className="db-roomrow-body">
        {room.floor >= 0 && <p className="db-roomrow-kicker">{t(`floor.${room.floor}`)}</p>}
        <h3 className="db-roomrow-name">
          <Link href={`/rooms/${room.slug}${stayQuery}`}>{room.name}</Link>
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
          {stay && stayInfo && <span className="db-roomrow-total">{t("stayTotal", { total: formatPrice(stayInfo.totalPrice, room.currency, locale), nights: stay.nights })}</span>}
        </p>
        {booked ? (
          <>
            <p className="db-roomrow-booked">{t("bookedDates")}</p>
            <a href="#db-rooms-bar" className="db-roomrow-cta db-roomrow-cta--ghost">
              {t("changeDates")}
            </a>
          </>
        ) : stay ? (
          <Link href={`/book?room=${room.slug}&checkIn=${stay.checkIn}&checkOut=${stay.checkOut}&guests=${stay.guests}`} className="db-roomrow-cta">
            {t("reserveNow")}
          </Link>
        ) : (
          <Link href={`/rooms/${room.slug}`} className="db-roomrow-cta">
            {t("seeRoom")}
          </Link>
        )}
      </div>
    </article>
  );
}
