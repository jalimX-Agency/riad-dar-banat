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

  return (
    <form
      className="db-booking"
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
        if (roomSlug) params.set("room", roomSlug);
        router.push(`/book?${params.toString()}`);
      }}
    >
      <label className="db-field">
        {t("arrival")}
        <input type="date" required min={today} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
      </label>
      <label className="db-field">
        {t("departure")}
        <input type="date" required min={checkIn || today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
      </label>
      <label className="db-field">
        {t("guests")}
        <select value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>
              {t("adults", { count: n })}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="db-btn db-btn--main" lang={locale}>
        {t("check")}
      </button>
    </form>
  );
}
