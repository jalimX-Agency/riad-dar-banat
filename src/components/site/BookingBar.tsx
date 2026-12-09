"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { DateRangePicker } from "@/components/site/DateRangePicker";

/**
 * Static bar: it queries nothing until the guest submits dates,
 * so the page stays cached and the database stays asleep.
 */
export function BookingBar({ roomSlug }: { roomSlug?: string }) {
  const t = useTranslations("book");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checkIn, setCheckIn] = useState(searchParams.get("checkIn") ?? "");
  const [checkOut, setCheckOut] = useState(searchParams.get("checkOut") ?? "");
  const [guests, setGuests] = useState(() => {
    const g = Number(searchParams.get("guests"));
    return Number.isFinite(g) && g >= 1 && g <= 6 ? g : 2;
  });

  const nights =
    checkIn && checkOut ? Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000) : 0;

  // As soon as both dates are chosen, go straight to the filtered rooms.
  const initial = useRef({ checkIn, checkOut, guests });
  useEffect(() => {
    if (!checkIn || !checkOut || nights < 1) return;
    if (checkIn === initial.current.checkIn && checkOut === initial.current.checkOut && guests === initial.current.guests) return;
    const params = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
    if (roomSlug) params.set("room", roomSlug);
    router.push(`/rooms?${params.toString()}`);
  }, [checkIn, checkOut, guests, nights, roomSlug, router]);

  return (
    <form
      className="db-booking db-booking--pill"
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
        if (roomSlug) params.set("room", roomSlug);
        router.push(`/rooms?${params.toString()}`);
      }}
    >
      <DateRangePicker
        checkIn={checkIn}
        checkOut={checkOut}
        onChange={(ci, co) => {
          setCheckIn(ci);
          setCheckOut(co);
        }}
        labels={{ arrival: t("arrival"), departure: t("departure"), placeholder: t("selectDates") }}
        locale={locale}
      />
      <label className="db-field db-field--2030 db-field--guests">
        <span className="db-field-label">{t("guests")}</span>
        <select value={guests} onChange={(e) => setGuests(Number(e.target.value))} aria-label={t("guests")}>
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>
              {t("adults", { count: n })}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="db-btn db-btn--main db-booking-submit" lang={locale} disabled={!checkIn || !checkOut}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>
        {t("check")}
        {nights > 0 && <span className="db-booking-nights">{t("nights", { count: nights })}</span>}
      </button>
    </form>
  );
}
