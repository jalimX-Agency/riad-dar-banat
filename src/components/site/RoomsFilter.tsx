"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { RoomRow, type RoomTerms } from "@/components/site/RoomRow";
import type { RoomView } from "@/lib/rooms";

export type StayInfo = {
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  available: Record<string, { available: boolean; totalPrice: number; depositDue: number }>;
};

/** With readDates, dates in the URL are checked live; the page around it stays cached. */
export function RoomsFilter({ rooms, locale, terms, readDates }: { rooms: RoomView[]; locale: string; terms: RoomTerms; readDates?: boolean }) {
  return readDates ? <RoomsWithDates rooms={rooms} locale={locale} terms={terms} /> : <RoomsList rooms={rooms} locale={locale} terms={terms} />;
}

function RoomsWithDates({ rooms, locale, terms }: { rooms: RoomView[]; locale: string; terms: RoomTerms }) {
  const sp = useSearchParams();
  const query = sp.get("checkIn") && sp.get("checkOut") ? `checkIn=${sp.get("checkIn")}&checkOut=${sp.get("checkOut")}&guests=${sp.get("guests") ?? 2}&locale=${locale}` : "";
  const [stay, setStay] = useState<StayInfo | null>(null);
  const [loading, setLoading] = useState(!!query);
  useEffect(() => {
    if (!query) return setStay(null);
    let live = true;
    setLoading(true);
    fetch(`/api/availability?${query}`)
      .then((r) => r.json())
      .then((d: { ok: boolean; stay?: StayInfo }) => live && setStay(d.ok && d.stay ? d.stay : null))
      .catch(() => live && setStay(null))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [query]);
  return <RoomsList rooms={rooms} locale={locale} terms={terms} stay={stay} loading={loading} />;
}

function RoomsList({ rooms, locale, terms, stay, loading }: { rooms: RoomView[]; locale: string; terms: RoomTerms; stay?: StayInfo | null; loading?: boolean }) {
  const t = useTranslations("rooms");
  const tRoom = useTranslations("room");
  // Six rooms need no filters: the booking bar above asks for dates and guests.
  // With dates, free rooms come first and booked ones follow, greyed.
  const free = stay ? rooms.filter((r) => stay.available[r.slug]?.available) : rooms;
  const booked = stay ? rooms.filter((r) => !stay.available[r.slug]?.available) : [];
  const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long" });
  return (
    <>
      {(stay || loading) && (
        <div className="dr-stay" aria-live="polite">
          {loading ? (
            <p>{tRoom("checking")}</p>
          ) : stay ? (
            <>
              <p>
                <strong>{t("availableCount", { count: free.length })}</strong>
                <span>{t("stayLine", { checkIn: day(stay.checkIn), checkOut: day(stay.checkOut), nights: stay.nights, guests: stay.guests })}</span>
              </p>
              <Link className="db-btn db-btn--text" href="/rooms">
                {t("stayClear")}
              </Link>
            </>
          ) : null}
        </div>
      )}
      {stay && free.length === 0 && <p className="dr-empty">{t("stayNone")}</p>}
      <table className={loading ? "dt-table is-loading" : "dt-table"} aria-busy={loading}>
        <thead>
          <tr>
            <th scope="col">{t("colRoom")}</th>
            <th scope="col">{t("colGuests")}</th>
            <th scope="col">{stay ? t("colPriceStay", { nights: stay.nights }) : t("colPrice")}</th>
            <th scope="col">{t("colConditions")}</th>
            <th scope="col">
              <span className="sr-only">{t("colAction")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {free.map((room, i) => (
            <RoomRow key={room.id} room={room} locale={locale} terms={terms} stay={stay ?? undefined} priority={i === 0} loading={loading} />
          ))}
          {booked.map((room) => (
            <RoomRow key={room.id} room={room} locale={locale} terms={terms} stay={stay ?? undefined} booked />
          ))}
        </tbody>
      </table>
    </>
  );
}
