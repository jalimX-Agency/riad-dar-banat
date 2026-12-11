"use client";

import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { DateRangePicker } from "@/components/site/DateRangePicker";

/**
 * The booking bar as one sentence in the house type, on the courtyard green:
 * "Du 23 déc. au 26 déc., pour 2 adultes  [Voir les chambres libres]".
 * No boxes: the dates are Marcellus on a gold thread, the action is the site's own button.
 */
export function StayBar({
  checkIn,
  checkOut,
  onDates,
  guests,
  onGuests,
  maxGuests,
  submitLabel,
  submitNote,
  disabled,
  onSubmit,
  id,
}: {
  checkIn: string;
  checkOut: string;
  onDates: (checkIn: string, checkOut: string) => void;
  guests: number;
  onGuests: (n: number) => void;
  maxGuests: number;
  submitLabel: string;
  submitNote?: string;
  disabled?: boolean;
  onSubmit: () => void;
  id?: string;
}) {
  const t = useTranslations("book");
  const locale = useLocale();
  return (
    <form
      id={id}
      className="ds-bar"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <DateRangePicker
        checkIn={checkIn}
        checkOut={checkOut}
        onChange={onDates}
        labels={{ arrival: t("arrival"), departure: t("departure"), placeholder: t("selectDates") }}
        words={{ from: t("dateFrom"), to: t("dateTo") }}
        locale={locale}
      />
      <div className="ds-guests" role="group" aria-label={t("guests")}>
        <span className="ds-word" aria-hidden="true">{t("forGuests")}</span>
        <span className="ds-value" aria-live="polite">{t("adults", { count: guests })}</span>
        <span className="ds-stepper">
          <button type="button" onClick={() => onGuests(Math.max(1, guests - 1))} disabled={guests <= 1} aria-label={t("lessGuests")}>
            <Minus aria-hidden="true" />
          </button>
          <button type="button" onClick={() => onGuests(Math.min(maxGuests, guests + 1))} disabled={guests >= maxGuests} aria-label={t("moreGuests")}>
            <Plus aria-hidden="true" />
          </button>
        </span>
      </div>
      <button type="submit" className="db-btn db-btn--main ds-go" lang={locale} disabled={disabled}>
        <span>{submitLabel}</span>
        {submitNote && <small>{submitNote}</small>}
      </button>
    </form>
  );
}
