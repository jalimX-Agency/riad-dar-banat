"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  labels: { arrival: string; departure: string; placeholder: string };
  locale: string;
  /** Sentence mode (the site's booking bar): "Du 23 déc. au 26 déc." instead of labelled boxes. */
  words?: { from: string; to: string };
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
 * Range calendar (no native date input). Two plain cells show the dates;
 * the panel says which date to pick next, shows the nights as a band, and
 * ends with a summary line, Clear and Done. Two months on desktop; on
 * phones it is a sheet from the bottom with the months stacked.
 */
export function DateRangePicker({ checkIn, checkOut, onChange, labels, locale, words }: Props) {
  const t = useTranslations("book");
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
    if (window.matchMedia("(min-width: 761px)").matches) calRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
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
  const fmt = useMemo(() => new Intl.DateTimeFormat(intlLocale, { weekday: "short", day: "numeric", month: "short" }), [intlLocale]);
  const shortFmt = useMemo(() => new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "short" }), [intlLocale]);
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
    // The range is complete: close, so the guest sees the sentence and the action.
    setOpen(false);
  };

  const shiftMonth = (n: number) => {
    const next = new Date(viewYear, viewMonth + n, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };
  const atFirstMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();

  const rangeEnd = co ? checkOut : checkIn && hover > checkIn ? hover : "";
  const inRange = (iso: string) => Boolean(checkIn && rangeEnd && iso > checkIn && iso < rangeEnd);
  const nights = ci && co ? Math.round((co.getTime() - ci.getTime()) / 86400000) : 0;

  const renderMonth = (year: number, month: number) => (
    <div className="ds-month" key={`${year}-${month}`}>
      <p className="ds-month-title">{monthFmt.format(new Date(year, month, 1))}</p>
      <div className="ds-weekdays" aria-hidden="true">
        {weekdays.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
      <div className="ds-grid">
        {monthGrid(year, month).map((d, i) => {
          if (!d) return <span key={i} />;
          const iso = toISO(d);
          const disabled = iso < todayISO;
          const isStart = iso === checkIn;
          const isEnd = iso === checkOut || (!co && iso === rangeEnd);
          const cls = ["ds-day", isStart ? "is-start" : "", isEnd ? "is-end" : "", inRange(iso) ? "is-in" : "", iso === todayISO ? "is-today" : ""]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={i}
              type="button"
              className={cls}
              disabled={disabled}
              aria-pressed={isStart || iso === checkOut}
              aria-label={fmt.format(d)}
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

  // The field being chosen right now: departure once an arrival is set and no departure yet.
  const picking = open ? (!ci || co ? "arrival" : "departure") : null;

  return (
    <div className="ds-dates" ref={rootRef}>
      {words ? (
        <>
          <button type="button" className={picking === "arrival" ? "ds-cell ds-cell--word is-picking" : "ds-cell ds-cell--word"} onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open} aria-label={`${labels.arrival}: ${ci ? fmt.format(ci) : labels.placeholder}`}>
            {ci && <span className="ds-word" aria-hidden="true">{words.from}</span>}
            <span className={ci ? "ds-value" : "ds-value is-empty"} aria-hidden="true">{ci ? shortFmt.format(ci) : labels.arrival}</span>
          </button>
          <button type="button" className={picking === "departure" ? "ds-cell ds-cell--word is-picking" : "ds-cell ds-cell--word"} onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open} aria-label={`${labels.departure}: ${co ? fmt.format(co) : labels.placeholder}`}>
            {co && <span className="ds-word" aria-hidden="true">{words.to}</span>}
            <span className={co ? "ds-value" : "ds-value is-empty"} aria-hidden="true">{co ? shortFmt.format(co) : labels.departure}</span>
          </button>
        </>
      ) : (
        <>
          <button type="button" className={picking === "arrival" ? "ds-cell is-picking" : "ds-cell"} onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="ds-label">{labels.arrival}</span>
        <span className={ci ? "ds-value" : "ds-value is-empty"}>{ci ? fmt.format(ci) : labels.placeholder}</span>
      </button>
          <button type="button" className={picking === "departure" ? "ds-cell is-picking" : "ds-cell"} onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open}>
        <span className="ds-label">{labels.departure}</span>
        <span className={co ? "ds-value" : "ds-value is-empty"}>{co ? fmt.format(co) : labels.placeholder}</span>
      </button>

        </>
      )}

      {open && (
        <div className="ds-cal" ref={calRef} role="dialog" aria-label={`${labels.arrival} / ${labels.departure}`}>
          <div className="ds-cal-head">
            <p className="ds-cal-hint" aria-live="polite">{!ci || co ? t("pickArrival") : t("pickDeparture")}</p>
            <div className="ds-cal-nav">
              {/* Jump straight to a month: a stay next autumn is one tap, not eleven. */}
              <select
                className="ds-cal-month"
                aria-label={t("jumpMonth")}
                value={`${viewYear}-${viewMonth}`}
                onChange={(e) => {
                  const [yy, mm] = e.target.value.split("-").map(Number);
                  setViewYear(yy);
                  setViewMonth(mm);
                }}
              >
                {Array.from({ length: 24 }, (_, i) => {
                  const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
                  return (
                    <option key={i} value={`${d.getFullYear()}-${d.getMonth()}`}>
                      {monthFmt.format(d)}
                    </option>
                  );
                })}
              </select>
              <button type="button" aria-label={t("prevMonth")} onClick={() => shiftMonth(-1)} disabled={atFirstMonth}>
                <ChevronLeft aria-hidden="true" />
              </button>
              <button type="button" aria-label={t("nextMonth")} onClick={() => shiftMonth(1)}>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="ds-months" onMouseLeave={() => setHover("")}>
            {renderMonth(viewYear, viewMonth)}
            {renderMonth(nextMonth.getFullYear(), nextMonth.getMonth())}
          </div>
          <div className="ds-cal-foot">
            <p>
              {ci ? shortFmt.format(ci) : "—"} → {co ? shortFmt.format(co) : "—"}
              {nights > 0 && <strong> · {t("nights", { count: nights })}</strong>}
            </p>
            <div>
              {ci && (
                <button type="button" className="db-btn db-btn--text" onClick={() => onChange("", "")}>
                  {t("clearDates")}
                </button>
              )}
              <button type="button" className="db-btn db-btn--main" onClick={() => setOpen(false)} disabled={!co}>
                {t("doneDates")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
