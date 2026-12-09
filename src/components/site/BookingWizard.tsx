"use client";

import { useState } from "react";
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

type Props = {
  chosen: RoomAvailability;
  cover: string | null;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  busy: boolean;
  onBack: () => void;
  onSubmit: (values: WizardValues) => void;
};

const EXTRAS = ["shuttle", "massage", "excursion", "dinner"] as const;

export function BookingWizard({ chosen, cover, checkIn, checkOut, guests, nights, busy, onBack, onSubmit }: Props) {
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
  const [showError, setShowError] = useState(false);

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : "en-GB", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(`${iso}T12:00:00`));

  const detailsValid = firstName.trim().length >= 1 && lastName.trim().length >= 1 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) && phone.trim().length >= 6;

  function next() {
    if (step === 1 && !detailsValid) {
      setShowError(true);
      return;
    }
    setShowError(false);
    setStep((s) => Math.min(4, s + 1));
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

  const steps = [t("stepDetails"), t("stepArrival"), t("stepExtras"), t("stepReview")];

  return (
    <div className="db-wizard">
      <div className="db-wizard-main">
        <ol className="db-wizard-steps" aria-label={t("stepsLabel")}>
          {steps.map((label, i) => (
            <li key={label} className={step === i + 1 ? "is-active" : step > i + 1 ? "is-done" : ""}>
              <span className="db-wizard-step-num">{i + 1}</span>
              <span>{label}</span>
            </li>
          ))}
        </ol>

        {step === 1 && (
          <div className="db-wizard-panel">
            <h3 className="db-wizard-title">{t("stepDetails")}</h3>
            <div className="db-wizard-grid">
              <label className="db-wizard-field">
                <span>{t("firstName")} *</span>
                <input value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" required />
              </label>
              <label className="db-wizard-field">
                <span>{t("lastName")} *</span>
                <input value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" required />
              </label>
              <label className="db-wizard-field">
                <span>{t("email")} *</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                <small>{t("emailHint")}</small>
              </label>
              <label className="db-wizard-field">
                <span>{t("phone")} *</span>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+212 6 00 00 00 00" autoComplete="tel" required />
                <small>{t("phoneHint")}</small>
              </label>
              <label className="db-wizard-field db-wizard-field--wide">
                <span>{t("country")}</span>
                <input value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country-name" />
              </label>
            </div>
            {showError && <p role="alert" className="db-wizard-error">{t("detailsError")}</p>}
          </div>
        )}

        {step === 2 && (
          <div className="db-wizard-panel">
            <h3 className="db-wizard-title">{t("stepArrival")}</h3>
            <div className="db-wizard-grid">
              <label className="db-wizard-field">
                <span>{t("arrivalTime")}</span>
                <select value={arrivalTime} onChange={(e) => setArrivalTime(e.target.value)}>
                  <option value="">{t("arrivalTimeUnknown")}</option>
                  {["13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "23:00"].map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </label>
              <label className="db-wizard-field db-wizard-field--wide">
                <span>{t("requests")}</span>
                <textarea value={requests} onChange={(e) => setRequests(e.target.value)} rows={4} placeholder={t("requestsPlaceholder")} />
              </label>
            </div>
            <p className="db-wizard-note">{tRoom("checkInOut", { in: "13:00", out: "12:00" })}</p>
          </div>
        )}

        {step === 3 && (
          <div className="db-wizard-panel">
            <h3 className="db-wizard-title">{t("stepExtras")}</h3>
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
          </div>
        )}

        {step === 4 && (
          <div className="db-wizard-panel">
            <h3 className="db-wizard-title">{t("stepReview")}</h3>
            <dl className="db-wizard-review">
              <div><dt>{t("name")}</dt><dd>{firstName} {lastName}</dd></div>
              <div><dt>{t("email")}</dt><dd>{email}</dd></div>
              <div><dt>{t("phone")}</dt><dd>{phone}</dd></div>
              {country && <div><dt>{t("country")}</dt><dd>{country}</dd></div>}
              {arrivalTime && <div><dt>{t("arrivalTime")}</dt><dd>{arrivalTime}</dd></div>}
              {extras.length > 0 && <div><dt>{t("extrasTitle")}</dt><dd>{extras.map((x) => t(`extra_${x}`)).join(", ")}</dd></div>}
              {requests && <div><dt>{t("requests")}</dt><dd>{requests}</dd></div>}
            </dl>
            <p className="db-wizard-note">{t("reviewLead")}</p>
          </div>
        )}

        <div className="db-wizard-actions">
          {step > 1 ? (
            <button type="button" className="db-wizard-back" onClick={() => setStep((s) => s - 1)}>{t("backStep")}</button>
          ) : (
            <button type="button" className="db-wizard-back" onClick={onBack}>{t("backStep")}</button>
          )}
          {step < 4 ? (
            <button type="button" className="db-btn db-btn--main db-wizard-next" onClick={next}>{t("continue")} →</button>
          ) : (
            <button type="button" className="db-btn db-btn--main db-wizard-next" onClick={confirm} disabled={busy}>
              {busy ? t("sending") : t("confirmBooking")}
            </button>
          )}
        </div>
        <p className="db-wizard-note db-wizard-nopay">{t("noPaymentNow")}</p>
      </div>

      <aside className="db-wizard-summary">
        {cover && <Image src={cover} alt={chosen.name} width={720} height={480} sizes="(max-width: 900px) 100vw, 360px" className="db-wizard-photo" />}
        <div className="db-wizard-summary-body">
          <p className="db-wizard-kicker">{t("roomLabel")}</p>
          <h3 className="db-wizard-room">{chosen.name}</h3>
          <ul className="db-wizard-facts">
            <li>{fmtDate(checkIn)} → {fmtDate(checkOut)}</li>
            <li>{t("nights", { count: nights })}</li>
            <li>{t("adults", { count: guests })}</li>
            <li>{t("breakfastIncluded")}</li>
          </ul>
          <div className="db-wizard-price">
            <p><span>{t("perNightLabel")}</span><span>{formatPrice(chosen.nightlyPrice, chosen.currency, locale)}</span></p>
            <p className="db-wizard-total"><span>{t("total")}</span><strong>{formatPrice(chosen.totalPrice, chosen.currency, locale)}</strong></p>
            <p><span>{t("deposit")}</span><strong>{formatPrice(chosen.depositDue, chosen.currency, locale)}</strong></p>
            <p className="db-wizard-muted"><span>{t("balance")}</span><span>{formatPrice(chosen.totalPrice - chosen.depositDue, chosen.currency, locale)}</span></p>
          </div>
          <div className="db-wizard-rules">
            <p className="db-wizard-kicker">{t("goodToKnow")}</p>
            <p>{tRoom("checkInOut", { in: "13:00", out: "12:00" })}</p>
            <p>{tRoom("deposit")}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
