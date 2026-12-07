"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Props = {
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  labels: { arrival: string; departure: string; placeholder: string };
  locale: string;
};

function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseISO(s: string): Date | null {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(d: Date, n: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

function monthGrid(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/**
 * Custom range calendar (no native date input): pick arrival, then
 * departure. Gold discs for the two ends, soft band for the nights
 * between, past dates disabled. Two months on desktop, one on phones.
 */
export function DateRangePicker({ checkIn, checkOut, onChange, labels, locale }: Props) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<string>("");
  const rootRef = useRef<HTMLDivElement>(null);
  const calRef = useRef<HTMLDivElement>(null);

  const todayISO = useMemo(() => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" }), []);
  const today = parseISO(todayISO) as Date;
  const ci = parseISO(checkIn);
  const co = parseISO(checkOut);

  const [viewYear, setViewYear] = useState((ci ?? today).getFullYear());
  const [viewMonth, setViewMonth] = useState((ci ?? today).getMonth());

  useEffect(() => {
    if (!open) return;
    // Bring the calendar fully into view (on /book it can open below the fold)
    calRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const intlLocale = locale === "en" ? "en-GB" : locale === "es" ? "es-ES" : "fr-FR";
  const fmt = useMemo(() => new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "short", year: "numeric" }), [intlLocale]);
  const monthFmt = useMemo(() => new Intl.DateTimeFormat(intlLocale, { month: "long", year: "numeric" }), [intlLocale]);
  const weekdayFmt = useMemo(() => new Intl.DateTimeFormat(intlLocale, { weekday: "narrow" }), [intlLocale]);
  const weekdays = useMemo(() => {
    const monday = new Date(2024, 0, 1); // a Monday
    return Array.from({ length: 7 }, (_, i) => weekdayFmt.format(addDays(monday, i)));
  }, [weekdayFmt]);

  const pick = (d: Date) => {
    const iso = toISO(d);
    if (!ci || (ci && co) || iso <= checkIn) {
      onChange(iso, "");
      return;
    }
    onChange(checkIn, iso);
    setOpen(false);
  };

  const shiftMonth = (n: number) => {
    const next = new Date(viewYear, viewMonth + n, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const rangeEnd = co ? checkOut : hover;
  const inRange = (iso: string) => Boolean(checkIn && rangeEnd && iso > checkIn && iso < rangeEnd);

  const renderMonth = (year: number, month: number) => (
    <div className="db-cal-month" key={`${year}-${month}`}>
      <p className="db-cal-title">{monthFmt.format(new Date(year, month, 1))}</p>
      <div className="db-cal-weekdays" aria-hidden="true">
        {weekdays.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
      <div className="db-cal-grid">
        {monthGrid(year, month).map((d, i) => {
          if (!d) return <span key={i} className="db-cal-empty" />;
          const iso = toISO(d);
          const disabled = iso < todayISO;
          const isStart = iso === checkIn;
          const isEnd = iso === checkOut;
          const cls = [
            "db-cal-day",
            disabled ? "is-disabled" : "",
            isStart || isEnd ? "is-edge" : "",
            inRange(iso) ? "is-inrange" : "",
            iso === todayISO ? "is-today" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={i}
              type="button"
              className={cls}
              disabled={disabled}
              aria-pressed={isStart || isEnd}
              onClick={() => pick(d)}
              onMouseEnter={() => setHover(iso)}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );

  const nextMonth = new Date(viewYear, viewMonth + 1, 1);

  return (
    <div className="db-daterange" ref={rootRef}>
      <button type="button" className="db-field db-field--2030 db-date-trigger" onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="db-field-label">{labels.arrival}</span>
        <span className={`db-date-value ${ci ? "" : "is-empty"}`}>{ci ? fmt.format(ci) : labels.placeholder}</span>
      </button>
      <span className="db-booking-arrow" aria-hidden="true">
        →
      </span>
      <button type="button" className="db-field db-field--2030 db-date-trigger" onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="db-field-label">{labels.departure}</span>
        <span className={`db-date-value ${co ? "" : "is-empty"}`}>{co ? fmt.format(co) : labels.placeholder}</span>
      </button>

      {open && (
        <div className="db-cal" ref={calRef} role="dialog" aria-label={`${labels.arrival} / ${labels.departure}`}>
          <div className="db-cal-nav">
            <button type="button" aria-label="‹" onClick={() => shiftMonth(-1)}>
              ‹
            </button>
            <button type="button" aria-label="›" onClick={() => shiftMonth(1)}>
              ›
            </button>
          </div>
          <div className="db-cal-months">
            {renderMonth(viewYear, viewMonth)}
            {renderMonth(nextMonth.getFullYear(), nextMonth.getMonth())}
          </div>
        </div>
      )}
    </div>
  );
}
