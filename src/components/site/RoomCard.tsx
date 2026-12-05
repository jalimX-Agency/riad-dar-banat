import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatPrice } from "@/lib/format";
import type { RoomView } from "@/lib/rooms";

export function RoomCard({ room, locale }: { room: RoomView; locale: string }) {
  const t = useTranslations("rooms");
  const meta = [room.view, t("guests", { count: room.maxAdults }), room.breakfastIncluded ? t("breakfast") : ""].filter(Boolean).join(" · ");
  return (
    <Link href={`/rooms/${room.slug}`} className="db-room">
      {room.cover && (
        <span className="db-room-media block">
          <Image src={room.cover} alt={room.name} width={828} height={787} sizes="(min-width: 768px) 33vw, 100vw" className="db-arch" />
        </span>
      )}
      {room.floor >= 0 && <p className="text-sm font-semibold tracking-wide text-accent-text uppercase">{t(`floor.${room.floor}`)}</p>}
      <h3>{room.name}</h3>
      <p>{meta}</p>
      {room.beds && <p>{room.beds}</p>}
      <p>
        <strong>{formatPrice(room.basePrice, room.currency, locale)}</strong> {t("perNight")}
        {room.extraGuestPrice ? (
          <> · {t("priceForGuests", { price: formatPrice(room.basePrice + room.extraGuestPrice, room.currency, locale), count: room.maxAdults })}</>
        ) : null}
        {room.breakfastIncluded && <> · {t("breakfast")}</>}
      </p>
      <span className="db-btn db-btn--text db-room-cta">{t("seeRoom")}</span>
    </Link>
  );
}
