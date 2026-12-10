"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { RoomRow } from "@/components/site/RoomRow";
import type { RoomView } from "@/lib/rooms";

export type StayInfo = {
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  available: Record<string, { available: boolean; totalPrice: number; depositDue: number }>;
};

/** With readDates, dates in the URL are checked live; the page around it stays cached. */
export function RoomsFilter({ rooms, locale, readDates }: { rooms: RoomView[]; locale: string; readDates?: boolean }) {
  return readDates ? <RoomsWithDates rooms={rooms} locale={locale} /> : <RoomsList rooms={rooms} locale={locale} />;
}

function RoomsWithDates({ rooms, locale }: { rooms: RoomView[]; locale: string }) {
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
  return <RoomsList rooms={rooms} locale={locale} stay={stay} loading={loading} />;
}

function RoomsList({ rooms, locale, stay, loading }: { rooms: RoomView[]; locale: string; stay?: StayInfo | null; loading?: boolean }) {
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
      <div className="dr-list">
        {free.map((room, i) => (
          <RoomRow key={room.id} room={room} locale={locale} stay={stay ?? undefined} priority={i === 0} />
        ))}
        {booked.map((room) => (
          <RoomRow key={room.id} room={room} locale={locale} stay={stay ?? undefined} booked />
        ))}
      </div>
    </>
  );
}
