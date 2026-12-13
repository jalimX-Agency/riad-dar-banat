"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import type { RoomAvailability } from "@/lib/booking";
import { formatPrice } from "@/lib/format";

export type WizardValues = {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  notes: string;
};

/** One room of the reservation, with the guests in it and its price for them. */
export type StayTerms = { depositPct: number; checkInTime: string; checkOutTime: string };

export type PickedRoom = { room: RoomAvailability; guests: number; total: number; deposit: number };

type Props = {
  picked: PickedRoom[];
  cover: string | null;
  checkIn: string;
  checkOut: string;
  nights: number;
  busy: boolean;
  /** A submit error, shown beside the confirm button. */
  error?: string | null;
  onBack: () => void;
  onSubmit: (values: WizardValues) => void;
  terms: StayTerms;
};

const EXTRAS = ["shuttle", "massage", "excursion", "dinner"] as const;
const LAST = 3;

type Field = "firstName" | "lastName" | "email" | "phone";

export function stayDate(iso: string, locale: string, weekday: "short" | "long" = "short") {
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : "en-GB", {
    weekday,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}

export function BookingWizard({ picked, cover, checkIn, checkOut, nights, busy, error, onBack, onSubmit, terms }: Props) {
  const t = useTranslations("book");
  const tRoom = useTranslations("room");
  const locale = useLocale();
  const [step, setStep] = useState(1);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [requests, setRequests] = useState("");
  const [extras, setExtras] = useState<string[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  const [typing, setTyping] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const fieldRefs = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});
  const shownStep = useRef(step);

  // Every step opens at its own title: the guest never lands mid-form.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    mainRef.current?.scrollIntoView({ block: "start" });
    titleRef.current?.focus({ preventScroll: true });
  }, [step]);

  const fieldErrors: Partial<Record<Field, string>> = {};
  if (!firstName.trim()) fieldErrors.firstName = t("errFirstName");
  if (!lastName.trim()) fieldErrors.lastName = t("errLastName");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) fieldErrors.email = t("errEmail");
  if (phone.replace(/\D/g, "").length < 6) fieldErrors.phone = t("errPhone");
  const shown = showErrors ? fieldErrors : {};

  function next() {
    if (step === 1) {
      const first = (["firstName", "lastName", "email", "phone"] as Field[]).find((f) => fieldErrors[f]);
      if (first) {
        setShowErrors(true);
        fieldRefs.current[first]?.focus();
        return;
      }
    }
    setStep((s) => Math.min(LAST, s + 1));
  }

  function confirm() {
    const parts: string[] = [];
    if (country.trim()) parts.push(`${t("country")}: ${country.trim()}`);
    if (arrivalTime) parts.push(`${t("arrivalTime")}: ${arrivalTime}`);
    if (extras.length) parts.push(`${t("extrasTitle")}: ${extras.map((x) => t(`extra_${x}`)).join(", ")}`);
    if (requests.trim()) parts.push(requests.trim());
    onSubmit({
      guestName: `${firstName.trim()} ${lastName.trim()}`,
      guestEmail: email.trim(),
      guestPhone: phone.trim(),
      notes: parts.join("\n"),
    });
  }

  const steps = [t("stepDetails"), t("stepArrival"), t("stepReview")];
  const currency = picked[0].room.currency;
  const sum = picked.reduce((n, p) => n + p.total, 0);
  const depositSum = picked.reduce((n, p) => n + p.deposit, 0);
  const guests = picked.reduce((n, p) => n + p.guests, 0);
  const names = picked.map((p) => p.room.name).join(" + ");
  const total = formatPrice(sum, currency, locale);

  const input = (
    field: Field,
    label: string,
    value: string,
    set: (v: string) => void,
    extra: React.InputHTMLAttributes<HTMLInputElement>,
    hint?: string,
  ) => {
    const err = shown[field];
    const hintId = `bw-${field}-hint`;
    return (
      <label className="db-wizard-field">
        <span>{label} *</span>
        <input
          ref={(el) => {
            fieldRefs.current[field] = el;
          }}
          value={value}
          onChange={(e) => set(e.target.value)}
          required
          aria-invalid={err ? true : undefined}
          aria-describedby={err || hint ? hintId : undefined}
          enterKeyHint="next"
          {...extra}
        />
        {err ? (
          <small id={hintId} className="db-wizard-field-error">{err}</small>
        ) : (
          hint && <small id={hintId}>{hint}</small>
        )}
      </label>
    );
  };

  return (
    <div
      className={typing ? "db-wizard is-typing" : "db-wizard"}
      onFocus={(e) => setTyping(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))}
      onBlur={() => setTyping(false)}
    >
      <div className="db-wizard-main" ref={mainRef}>
        {/* Phone: the stay in one line, so the first field sits on the first screen. */}
        <p className="db-wizard-mini">
          <strong>{names}</strong>
          <span>
            {stayDate(checkIn, locale)} → {stayDate(checkOut, locale)}
          </span>
          <span>
            {t("nights", { count: nights })} · {t("adults", { count: guests })} · <strong>{total}</strong>
          </span>
        </p>

        <ol className="db-wizard-steps" aria-label={t("stepsLabel")}>
          {steps.map((label, i) => (
            <li
              key={label}
              className={step === i + 1 ? "is-active" : step > i + 1 ? "is-done" : ""}
              aria-current={step === i + 1 ? "step" : undefined}
            >
              <span className="db-wizard-step-num">{i + 1}</span>
              <span>{label}</span>
            </li>
          ))}
        </ol>

        {step === 1 && (
          <div className="db-wizard-panel">
            <h2 className="db-wizard-title" ref={titleRef} tabIndex={-1}>{t("stepDetails")}</h2>
            <div className="db-wizard-grid">
              {input("firstName", t("firstName"), firstName, setFirstName, { autoComplete: "given-name", autoCapitalize: "words" })}
              {input("lastName", t("lastName"), lastName, setLastName, { autoComplete: "family-name", autoCapitalize: "words" })}
              {input("email", t("email"), email, setEmail, { type: "email", autoComplete: "email", autoCapitalize: "none", spellCheck: false }, t("emailHint"))}
              {input("phone", t("phone"), phone, setPhone, { type: "tel", autoComplete: "tel", placeholder: "+212 6 00 00 00 00" }, t("phoneHint"))}
              <label className="db-wizard-field db-wizard-field--wide">
                <span>{t("country")}</span>
                <input value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country-name" enterKeyHint="next" />
              </label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="db-wizard-panel">
            <h2 className="db-wizard-title" ref={titleRef} tabIndex={-1}>{t("stepArrival")}</h2>
            <div className="db-wizard-grid">
              <label className="db-wizard-field db-wizard-field--wide">
                <span>{t("arrivalTime")}</span>
                <select aria-label={t("arrivalTime")} value={arrivalTime} onChange={(e) => setArrivalTime(e.target.value)}>
                  <option value="">{t("arrivalTimeUnknown")}</option>
                  {["13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "23:00"].map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
                <small>{tRoom("checkInOut", { in: "13:00", out: "12:00" })}</small>
              </label>
            </div>
            <fieldset className="db-wizard-extras-set">
              <legend>{t("extrasTitle")}</legend>
              <p className="db-wizard-note">{t("extrasLead")}</p>
              <div className="db-wizard-extras">
                {EXTRAS.map((x) => (
                  <label key={x} className={extras.includes(x) ? "db-wizard-extra is-on" : "db-wizard-extra"}>
                    <input
                      type="checkbox"
                      checked={extras.includes(x)}
                      onChange={(e) => setExtras((prev) => (e.target.checked ? [...prev, x] : prev.filter((v) => v !== x)))}
                    />
                    <span>{t(`extra_${x}`)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="db-wizard-field db-wizard-field--wide db-wizard-requests">
              <span>{t("requests")}</span>
              <textarea value={requests} onChange={(e) => setRequests(e.target.value)} rows={3} placeholder={t("requestsPlaceholder")} />
            </label>
          </div>
        )}

        {step === LAST && (
          <div className="db-wizard-panel">
            <h2 className="db-wizard-title" ref={titleRef} tabIndex={-1}>{t("stepReview")}</h2>
            <dl className="db-wizard-review">
              <div><dt>{t("name")}</dt><dd>{firstName} {lastName}</dd></div>
              <div><dt>{t("email")}</dt><dd>{email}</dd></div>
              <div><dt>{t("phone")}</dt><dd>{phone}</dd></div>
              {country && <div><dt>{t("country")}</dt><dd>{country}</dd></div>}
              {arrivalTime && <div><dt>{t("arrivalTime")}</dt><dd>{arrivalTime}</dd></div>}
              {extras.length > 0 && <div><dt>{t("extrasTitle")}</dt><dd>{extras.map((x) => t(`extra_${x}`)).join(", ")}</dd></div>}
              {requests && <div><dt>{t("requests")}</dt><dd>{requests}</dd></div>}
            </dl>
            <button type="button" className="db-wizard-edit" onClick={() => setStep(1)}>{t("editDetails")}</button>
            <p className="db-wizard-note">{t("reviewLead")}</p>
          </div>
        )}

        {error && step === LAST && (
          <p role="alert" className="db-wizard-error">{error}</p>
        )}

        <div className="db-wizard-actions">
          <button type="button" className="db-wizard-back" onClick={step > 1 ? () => setStep((s) => s - 1) : onBack}>
            {t("backStep")}
          </button>
          {step < LAST ? (
            <button type="button" className="db-btn db-btn--main db-wizard-next" onClick={next}>{t("continue")}</button>
          ) : (
            <button type="button" className="db-btn db-btn--main db-wizard-next" onClick={confirm} disabled={busy} aria-busy={busy || undefined}>
              {busy ? t("sending") : t("confirmBooking")}
            </button>
          )}
        </div>
        <p className="db-wizard-note db-wizard-nopay">{t("noPaymentNow")}</p>
      </div>

      <aside className="db-wizard-summary" aria-label={names}>
        {cover && <Image src={cover} alt={picked[0].room.name} width={720} height={480} sizes="(max-width: 900px) 100vw, 360px" className="db-wizard-photo" />}
        <div className="db-wizard-summary-body">
          <h2 className="db-wizard-room">{picked.length > 1 ? t("roomsCount", { count: picked.length }) : names}</h2>
          <ul className="db-wizard-facts">
            <li>{stayDate(checkIn, locale)} → {stayDate(checkOut, locale)}</li>
            <li>{t("nights", { count: nights })}</li>
            <li>{t("adults", { count: guests })}</li>
            <li>{t("breakfastIncluded")}</li>
          </ul>
          <div className="db-wizard-price">
            {picked.length > 1 ? (
              picked.map((p) => (
                <p key={p.room.roomId}>
                  <span>{p.room.name} · {t("adults", { count: p.guests })}</span>
                  <span>{formatPrice(p.total, currency, locale)}</span>
                </p>
              ))
            ) : (
              <p><span>{t("perNightLabel")}</span><span>{formatPrice(sum / Math.max(1, nights), currency, locale)}</span></p>
            )}
            <p className="db-wizard-total"><span>{t("total")}</span><strong>{total}</strong></p>
            <p><span>{t("deposit", { pct: terms.depositPct })}</span><strong>{formatPrice(depositSum, currency, locale)}</strong></p>
            <p className="db-wizard-muted"><span>{t("balance")}</span><span>{formatPrice(sum - depositSum, currency, locale)}</span></p>
          </div>
          <div className="db-wizard-rules">
            <h3>{t("goodToKnow")}</h3>
            <p>{tRoom("checkInOut", { in: terms.checkInTime, out: terms.checkOutTime })}</p>
            <p>{tRoom("deposit", { pct: terms.depositPct })}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
