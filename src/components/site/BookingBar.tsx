"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

/**
 * Static bar: it queries nothing until the guest submits dates,
 * so the page stays cached and the database stays asleep.
 */
export function BookingBar({ roomSlug }: { roomSlug?: string }) {
  const t = useTranslations("book");
  const locale = useLocale();
  const router = useRouter();
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  // Client-only: computing "today" during render differs between server and
  // browser and breaks hydration on the date inputs' min attribute.
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" }));
  }, []);

  const nights =
    checkIn && checkOut ? Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000) : 0;

  // Picking an arrival moves an empty or earlier departure to the next day,
  // so the guest never submits a range the booking page would reject.
  // Date-only strings are parsed as UTC, so the arithmetic cannot drift.
  const handleCheckIn = (value: string) => {
    setCheckIn(value);
    if (value && (!checkOut || checkOut <= value)) {
      const next = new Date(Date.parse(value) + 86400000);
      setCheckOut(next.toISOString().slice(0, 10));
    }
  };

  return (
    <form
      className="db-booking db-booking--pill"
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
        if (roomSlug) params.set("room", roomSlug);
        router.push(`/book?${params.toString()}`);
      }}
    >
      <label className="db-field db-field--2030">
        <span className="db-field-label">{t("arrival")}</span>
        <input type="date" required min={today} value={checkIn} onChange={(e) => handleCheckIn(e.target.value)} />
      </label>
      <span className="db-booking-arrow" aria-hidden="true">
        →
      </span>
      <label className="db-field db-field--2030">
        <span className="db-field-label">{t("departure")}</span>
        <input type="date" required min={checkIn || today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
      </label>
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
      <button type="submit" className="db-btn db-btn--main db-booking-submit" lang={locale}>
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
