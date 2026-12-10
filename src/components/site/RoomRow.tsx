import Image from "next/image";
import { useTranslations } from "next-intl";
import { BedDouble, Check, User } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import type { RoomView } from "@/lib/rooms";
import type { StayInfo } from "@/components/site/RoomsFilter";

export type RoomTerms = { depositPct: number; checkInTime: string };

/**
 * One row of the availability table (Booking.com layout): room type, guests,
 * price, conditions, action. On phones the row becomes a card.
 */
export function RoomRow({
  room,
  locale,
  stay,
  terms,
  booked = false,
  priority = false,
  loading = false,
}: {
  room: RoomView;
  locale: string;
  stay?: StayInfo;
  terms: RoomTerms;
  booked?: boolean;
  priority?: boolean;
  loading?: boolean;
}) {
  const t = useTranslations("rooms");
  const tAmenities = useTranslations("amenities");
  const stayInfo = stay?.available[room.slug];
  const stayQuery = stay
    ? `?checkIn=${stay.checkIn}&checkOut=${stay.checkOut}&guests=${stay.guests}`
    : "";
  const known = room.amenities.filter((a) => tAmenities.has(a));
  const shown = known.slice(0, 5);
  const cover = room.cover ?? room.images[0];
  const size = [
    room.sizeM2 ? t("size", { size: room.sizeM2 }) : "",
    room.floor >= 0 ? t(`floor.${room.floor}`) : "",
    room.view,
  ].filter(Boolean);
  return (
    <tr className={booked ? "dt-row is-booked" : "dt-row"}>
      <td className="dt-room">
        <div className="dt-room-in">
          {cover && (
            <Link
              href={`/rooms/${room.slug}${stayQuery}`}
              className="dt-photo"
              tabIndex={-1}
              aria-hidden="true"
            >
              <Image
                src={cover}
                alt=""
                fill
                sizes="(min-width: 900px) 168px, 100vw"
                priority={priority}
              />
            </Link>
          )}
          <div className="dt-room-text">
            <h2 className="dt-name">
              <Link href={`/rooms/${room.slug}${stayQuery}`}>{room.name}</Link>
            </h2>
            {room.beds && (
              <p className="dt-beds">
                <BedDouble aria-hidden="true" />
                {room.beds}
              </p>
            )}
            {size.length > 0 && (
              <ul className="dt-tags">
                {size.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            )}
            {shown.length > 0 && (
              <ul className="dt-checks dt-checks--muted">
                {shown.map((a) => (
                  <li key={a}>
                    <Check aria-hidden="true" />
                    {tAmenities(a)}
                  </li>
                ))}
                {known.length > shown.length && (
                  <li className="dt-more">
                    {t("moreAmenities", { count: known.length - shown.length })}
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      </td>
      <td className="dt-guests" data-label={t("colGuests")}>
        <span
          className="dt-people"
          aria-label={t("maxGuests", { count: room.maxAdults })}
          role="img"
        >
          {Array.from({ length: room.maxAdults }, (_, i) => (
            <User key={i} aria-hidden="true" />
          ))}
        </span>
      </td>
      <td
        className="dt-price"
        data-label={
          stay ? t("colPriceStay", { nights: stay.nights }) : t("colPrice")
        }
      >
        {stay && stayInfo && !booked ? (
          <>
            <strong>
              {formatPrice(stayInfo.totalPrice, room.currency, locale)}
            </strong>
            <span>
              {t("perNightValue", {
                price: formatPrice(
                  Math.round(stayInfo.totalPrice / stay.nights),
                  room.currency,
                  locale,
                ),
              })}
            </span>
          </>
        ) : (
          <>
            <strong>
              {formatPrice(room.basePrice, room.currency, locale)}
            </strong>
            {room.extraGuestPrice ? (
              <span>
                {t("priceForGuests", {
                  price: formatPrice(
                    room.basePrice + room.extraGuestPrice,
                    room.currency,
                    locale,
                  ),
                  count: room.maxAdults,
                })}
              </span>
            ) : null}
          </>
        )}
      </td>
      <td className="dt-terms" data-label={t("colConditions")}>
        <ul className="dt-checks">
          {room.breakfastIncluded && (
            <li className="is-good">
              <Check aria-hidden="true" />
              {t("condBreakfast")}
            </li>
          )}
          <li>
            <Check aria-hidden="true" />
            {t("condDeposit", { pct: terms.depositPct })}
          </li>
          <li>
            <Check aria-hidden="true" />
            {t("condCheckin", { time: terms.checkInTime })}
          </li>
        </ul>
      </td>
      <td className="dt-action">
        {loading ? (
          <span className="sk-btn dt-sk-btn" aria-hidden="true" />
        ) : booked ? (
          <p className="dt-soldout">{t("soldOut")}</p>
        ) : stay ? (
          <Link
            href={`/book?room=${room.slug}&checkIn=${stay.checkIn}&checkOut=${stay.checkOut}&guests=${stay.guests}`}
            className="db-btn db-btn--main"
          >
            {t("reserveNow")}
          </Link>
        ) : (
          <a href="#db-rooms-bar" className="db-btn db-btn--line">
            {t("chooseDates")}
          </a>
        )}
        <Link href={`/rooms/${room.slug}${stayQuery}`} className="dt-link">
          {t("seeRoom")}
        </Link>
      </td>
    </tr>
  );
}
