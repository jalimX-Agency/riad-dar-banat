"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { Minus, Plus } from "lucide-react";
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
      className="ds-bar"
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
      <div className="ds-cell ds-guests" role="group" aria-label={t("guests")}>
        <span className="ds-label">{t("guests")}</span>
        <span className="ds-stepper">
          <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} disabled={guests <= 1} aria-label={t("lessGuests")}>
            <Minus aria-hidden="true" />
          </button>
          <span className="ds-value" aria-live="polite">{t("adults", { count: guests })}</span>
          <button type="button" onClick={() => setGuests((g) => Math.min(3, g + 1))} disabled={guests >= 3} aria-label={t("moreGuests")}>
            <Plus aria-hidden="true" />
          </button>
        </span>
      </div>
      <button type="submit" className="ds-submit" lang={locale} disabled={!checkIn || !checkOut}>
        {t("seeFreeRooms")}
        {nights > 0 && <span>{t("nights", { count: nights })}</span>}
      </button>
    </form>
  );
}
