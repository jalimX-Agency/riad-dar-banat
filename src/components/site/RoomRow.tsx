import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import type { RoomView } from "@/lib/rooms";
import type { StayInfo } from "@/components/site/RoomsFilter";

/**
 * Rooms list row: a wide square-cornered photo, then the facts a guest
 * compares (guests, size, floor, beds, price) as plain text on hairlines.
 */
export function RoomRow({ room, locale, stay, booked = false, priority = false }: { room: RoomView; locale: string; stay?: StayInfo; booked?: boolean; priority?: boolean }) {
  const t = useTranslations("rooms");
  const tAmenities = useTranslations("amenities");
  const stayInfo = stay?.available[room.slug];
  const stayQuery = stay ? `?checkIn=${stay.checkIn}&checkOut=${stay.checkOut}&guests=${stay.guests}` : "";
  const facts = [
    t("guests", { count: room.maxAdults }),
    room.sizeM2 ? t("size", { size: room.sizeM2 }) : "",
    room.floor >= 0 ? t(`floor.${room.floor}`) : "",
    room.view,
  ].filter(Boolean);
  const amenities = room.amenities.filter((a) => tAmenities.has(a)).slice(0, 4).map((a) => tAmenities(a));
  const cover = room.cover ?? room.images[0];
  return (
    <article className={booked ? "dr-row is-booked" : "dr-row"}>
      {cover && (
        <Link href={`/rooms/${room.slug}${stayQuery}`} className="dr-row-photo" tabIndex={-1} aria-hidden="true">
          <Image src={cover} alt="" fill sizes="(min-width: 900px) 58vw, 100vw" priority={priority} />
        </Link>
      )}
      <div className="dr-row-body">
        <h2 className="dr-row-name">
          <Link href={`/rooms/${room.slug}${stayQuery}`}>{room.name}</Link>
        </h2>
        {room.tagline && <p className="dr-row-tagline">{room.tagline}</p>}
        <p className="dr-row-facts">{facts.join(" · ")}</p>
        {room.beds && <p className="dr-row-line">{room.beds}</p>}
        {amenities.length > 0 && <p className="dr-row-line">{amenities.join(" · ")}</p>}
        <div className="dr-row-price">
          {stay && stayInfo && !booked ? (
            <>
              <strong>{t("stayTotal", { total: formatPrice(stayInfo.totalPrice, room.currency, locale), nights: stay.nights })}</strong>
              <span>{room.breakfastIncluded ? t("breakfast") : ""}</span>
            </>
          ) : (
            <>
              <strong>
                {formatPrice(room.basePrice, room.currency, locale)} <span>{t("perNight")}</span>
              </strong>
              <span>
                {[room.extraGuestPrice ? t("priceForGuests", { price: formatPrice(room.basePrice + room.extraGuestPrice, room.currency, locale), count: room.maxAdults }) : "", room.breakfastIncluded ? t("breakfast") : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </>
          )}
        </div>
        <div className="dr-row-actions">
          {booked ? (
            <p className="dr-row-booked">{t("bookedDates")}</p>
          ) : stay ? (
            <Link href={`/book?room=${room.slug}&checkIn=${stay.checkIn}&checkOut=${stay.checkOut}&guests=${stay.guests}`} className="db-btn db-btn--main">
              {t("reserveNow")}
            </Link>
          ) : null}
          <Link href={`/rooms/${room.slug}${stayQuery}`} className={stay && !booked ? "db-btn db-btn--text" : "db-btn db-btn--line"}>
            {t("seeRoom")}
          </Link>
        </div>
      </div>
    </article>
  );
}
