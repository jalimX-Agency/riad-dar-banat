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

  return (
    <form
      className="db-booking db-booking--2030"
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
        if (roomSlug) params.set("room", roomSlug);
        router.push(`/book?${params.toString()}`);
      }}
    >
      <label className="db-field db-field--2030">
        <span className="db-field-label">{t("arrival")}</span>
        <input type="date" required min={today} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
      </label>
      <span className="db-booking-arrow" aria-hidden="true">
        →
      </span>
      <label className="db-field db-field--2030">
        <span className="db-field-label">{t("departure")}</span>
        <input type="date" required min={checkIn || today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
      </label>
      <div className="db-field db-field--2030">
        <span className="db-field-label" id="db-guests-label">
          {t("guests")}
        </span>
        <div className="db-guests-seg" role="radiogroup" aria-labelledby="db-guests-label">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={guests === n}
              className={guests === n ? "is-active" : ""}
              onClick={() => setGuests(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <button type="submit" className="db-btn db-btn--main db-booking-submit" lang={locale}>
        {t("check")}
        {nights > 0 && <span className="db-booking-nights">{t("nights", { count: nights })}</span>}
      </button>
    </form>
  );
}
