"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StayBar } from "@/components/site/StayBar";
import {
  BookingWizard,
  stayDate,
  type WizardValues,
} from "@/components/site/BookingWizard";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { getRoomForBooking, submitBooking } from "@/app/[locale]/book/actions";
import type { RoomAvailability, StayError } from "@/lib/booking";

type AvailabilityResult =
  | { ok: true; nights: number; rooms: RoomAvailability[] }
  | { ok: false; error: StayError };

/** GET, not a server action: actions run one at a time, a fetch starts at once. */
async function fetchAvailability(
  locale: string,
  checkIn: string,
  checkOut: string,
  guests: number,
): Promise<AvailabilityResult | null> {
  const q = new URLSearchParams({
    checkIn,
    checkOut,
    guests: String(guests),
    locale,
    full: "1",
  });
  try {
    const res = await fetch(`/api/availability?${q}`, { cache: "no-store" });
    if (!res.ok && res.status !== 200)
      return res.status === 400
        ? { ok: false, error: "dates" as StayError }
        : null;
    return (await res.json()) as AvailabilityResult;
  } catch {
    return null;
  }
}
import { formatPrice } from "@/lib/format";

type Step = "dates" | "results" | "details" | "done";

export function BookingFlow({
  houseWhatsapp = "",
}: {
  houseWhatsapp?: string;
}) {
  const t = useTranslations("book");
  const locale = useLocale();
  const params = useSearchParams();
  const [step, setStep] = useState<Step>("dates");
  const [checkIn, setCheckIn] = useState(params.get("checkIn") ?? "");
  const [checkOut, setCheckOut] = useState(params.get("checkOut") ?? "");
  const [guests, setGuests] = useState(Number(params.get("guests") ?? 2) || 2);
  const [nights, setNights] = useState(0);
  const [rooms, setRooms] = useState<RoomAvailability[]>([]);
  const [chosen, setChosen] = useState<RoomAvailability | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");
  const [bookingPath, setBookingPath] = useState("");
  const roomSlug = params.get("room");
  const [roomInfo, setRoomInfo] =
    useState<Awaited<ReturnType<typeof getRoomForBooking>>>(null);
  const [roomUnavailable, setRoomUnavailable] = useState(false);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const lastStep = useRef<Step>(step);

  // A new screen (the form, the thank-you) opens at the top, heading focused:
  // without this the guest stays at the scroll position of the old screen.
  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    if (step === "details" || step === "done") window.scrollTo({ top: 0 });
    if (step === "done") doneRef.current?.focus({ preventScroll: true });
  }, [step]);

  // Direct "book this room" entry: load the room card so the guest lands
  // on one form (room + dates + details), same booking system.
  useEffect(() => {
    if (!roomSlug || (params.get("checkIn") && params.get("checkOut"))) return;
    void getRoomForBooking(locale, roomSlug).then((info) => {
      setRoomInfo(info);
      if (info) setGuests((g) => Math.min(g, info.maxAdults));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomSlug, locale]);

  const search = useCallback(async () => {
    setBusy(true);
    setError(null);
    let res = await fetchAvailability(locale, checkIn, checkOut, guests);
    if (!res) {
      await new Promise((r) => setTimeout(r, 800));
      res = await fetchAvailability(locale, checkIn, checkOut, guests);
    }
    setBusy(false);
    if (!res) {
      setError(t("errors.generic"));
      return;
    }
    if (!res.ok) {
      setError(t(`errors.${res.error}`));
      setStep("dates");
      return;
    }
    setNights(res.nights);
    setRooms(res.rooms);
    const wanted = params.get("room");
    const preselected = wanted
      ? res.rooms.find((r) => r.slug === wanted && r.available)
      : undefined;
    if (preselected) {
      setRoomUnavailable(false);
      setChosen(preselected);
      setStep("details");
    } else if (wanted) {
      const line = res.rooms.find((r) => r.slug === wanted);
      if (line)
        setRoomInfo({
          slug: line.slug,
          name: line.name,
          cover: line.cover ?? "",
          basePrice: line.basePrice,
          extraGuestPrice: line.extraGuestPrice,
          currency: line.currency,
          maxAdults: line.maxAdults,
        });
      setRoomUnavailable(true);
      setStep("dates");
    } else {
      setStep("results");
    }
  }, [checkIn, checkOut, guests, locale, params, t]);

  // Arriving from the booking bar or a room page: search straight away.
  useEffect(() => {
    if (params.get("checkIn") && params.get("checkOut")) void search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const maxGuests = roomInfo?.maxAdults ?? 3;
  const directEntry = Boolean(roomSlug && checkIn && checkOut);
  const directLoading =
    directEntry && step !== "details" && step !== "done" && !roomUnavailable;

  async function onSubmitBooking(values: WizardValues) {
    if (!chosen) return;
    setBusy(true);
    setError(null);
    const res = await submitBooking({
      roomId: chosen.roomId,
      checkIn,
      checkOut,
      guests,
      guestName: values.guestName,
      guestEmail: values.guestEmail,
      guestPhone: values.guestPhone,
      notes: values.notes,
      locale: locale === "en" || locale === "es" ? locale : "fr",
    });
    setBusy(false);
    if (!res.ok) {
      setError(t(`errors.${res.error}`));
      if (res.error === "taken") setStep("results");
      return;
    }
    setReference(res.reference);
    setBookingPath(res.path);
    setStep("done");
  }

  if (step === "done" && chosen) {
    const colon = locale === "fr" ? " : " : ": ";
    return (
      <div className="max-w-[68ch]">
        <h1 className="text-display-m" ref={doneRef} tabIndex={-1}>
          {t("doneTitle")}
        </h1>
        <p className="mt-6 text-lead">{t("doneLead")}</p>
        <div className="mt-10 grid gap-2 border-t border-line pt-6">
          <p>
            <strong>{chosen.name}</strong> · {t("nights", { count: nights })} ·{" "}
            {t("adults", { count: guests })}
          </p>
          <p>
            {t("arrival")}{colon}{stayDate(checkIn, locale, "long")} · {t("departure")}{colon}
            {stayDate(checkOut, locale, "long")}
          </p>
          <p>
            {t("total")}{colon}
            <strong>
              {formatPrice(chosen.totalPrice, chosen.currency, locale)}
            </strong>{" "}
            · {t("deposit")}{colon}
            {formatPrice(chosen.depositDue, chosen.currency, locale)} ·{" "}
            {t("balance")}{colon}
            {formatPrice(
              chosen.totalPrice - chosen.depositDue,
              chosen.currency,
              locale,
            )}
          </p>
          <p>
            {t("reference")}{colon}<strong>{reference}</strong>
          </p>
        </div>
        {bookingPath && (
          <Link className="db-btn db-btn--main mt-8 inline-flex" href={bookingPath}>
            {t("viewBooking")}
          </Link>
        )}
        {houseWhatsapp.replace(/\D/g, "") && (
          <div className="mt-8">
            <p className="max-w-[52ch] text-ink-muted">{t("whatsappLead")}</p>
            <a
              className="db-btn db-btn--line mt-4 inline-flex"
              href={`https://wa.me/${houseWhatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
                t("whatsappMsg", { reference, room: chosen.name, checkIn }),
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              {t("whatsappCta")}
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {step !== "details" && step !== "done" && (
        <>
          <h1 className="db-wizard-heading">{t("title")}</h1>
          <p className="db-wizard-lead">{t("lead")}</p>
          <div className="mt-10" />
        </>
      )}
      {directLoading && (
        <BookingSkeleton label={t("checkingRoom")} variant="details" />
      )}
      {roomInfo && step !== "details" && !directLoading && (
        <article className="mb-10 grid gap-6 border-t border-line pt-8 md:grid-cols-[280px_1fr]">
          {roomInfo.cover && (
            <Image
              src={roomInfo.cover}
              alt={roomInfo.name}
              width={560}
              height={520}
              sizes="280px"
              className="db-arch"
            />
          )}
          <div>
            <h2 className="text-display-m">{roomInfo.name}</h2>
            <p className="mt-2 text-ink-muted">
              {formatPrice(roomInfo.basePrice, roomInfo.currency, locale)}{" "}
              {t("perNight")}
              {roomInfo.extraGuestPrice !== null && roomInfo.maxAdults > 2
                ? ` · ${formatPrice(roomInfo.basePrice + roomInfo.extraGuestPrice, roomInfo.currency, locale)} ${t("forThree")}`
                : ""}
            </p>
            <p className="mt-2">{t("breakfastIncluded")}</p>
            <p className="mt-4 text-ink-muted">{t("roomDirectLead")}</p>
          </div>
        </article>
      )}
      {roomUnavailable && roomInfo && (
        <div className="mb-8">
          <p role="alert" className="font-semibold text-error">
            {t("roomUnavailable", { name: roomInfo.name })}
          </p>
          <button
            type="button"
            className="db-btn db-btn--main mt-4"
            onClick={() => {
              setRoomUnavailable(false);
              setStep("results");
            }}
          >
            {t("seeOtherRooms")}
          </button>
        </div>
      )}
      {step !== "details" && !directLoading && (
        <StayBar
          checkIn={checkIn}
          checkOut={checkOut}
          onDates={(ci, co) => {
            setCheckIn(ci);
            setCheckOut(co);
          }}
          guests={guests}
          onGuests={setGuests}
          maxGuests={maxGuests}
          submitLabel={roomInfo ? t("checkRoom") : t("check")}
          disabled={busy || !checkIn || !checkOut}
          onSubmit={() => void search()}
        />
      )}

      {error && step !== "details" && (
        <p role="alert" className="mt-6 font-semibold text-error">
          {error}
        </p>
      )}

      {busy && step !== "details" && !directLoading && (
        <BookingSkeleton label={t("checkingRoom")} variant="results" />
      )}

      {step === "results" && !busy && (
        <div className="mt-12 grid gap-8">
          {rooms.map((room) => (
            <article
              key={room.roomId}
              className="grid gap-6 border-t border-line pt-8 md:grid-cols-[280px_1fr_auto]"
            >
              {room.cover && (
                <Image
                  src={room.cover}
                  alt={room.name}
                  width={560}
                  height={520}
                  sizes="280px"
                  className="db-arch"
                />
              )}
              <div>
                <h3 className="text-display-m">{room.name}</h3>
                <p className="mt-2 text-ink-muted">
                  {t("adults", { count: guests })} ·{" "}
                  {formatPrice(room.nightlyPrice, room.currency, locale)}{" "}
                  {t("perNight")}
                  {room.maxAdults > guests && (
                    <> ({t("capacity", { count: room.maxAdults })})</>
                  )}
                </p>
                <p className="mt-4">
                  {t("stayPrice")} ({t("nights", { count: nights })})
                  {locale === "fr" ? " : " : ": "}
                  <strong className="text-accent-text tabular-nums">
                    {formatPrice(room.totalPrice, room.currency, locale)}
                  </strong>
                </p>
                <p className="text-ink-muted">
                  {t("deposit")} :{" "}
                  {formatPrice(room.depositDue, room.currency, locale)}
                </p>
              </div>
              <div className="flex flex-col items-start gap-3">
                {room.available ? (
                  <>
                    <span className="font-semibold text-accent-text">
                      {t("available")}
                    </span>
                    <button
                      type="button"
                      className="db-btn db-btn--main"
                      onClick={() => {
                        setChosen(room);
                        setStep("details");
                      }}
                    >
                      {t("choose")}
                    </button>
                  </>
                ) : (
                  <span className="font-semibold text-ink-muted">
                    {room.minNights > room.nights
                      ? t("minStay", { count: room.minNights })
                      : t("unavailable")}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {step === "details" && chosen && (
        <div className="mt-4">
          <h1 className="db-wizard-heading">{t("completeTitle")}</h1>
          <p className="db-wizard-lead">{t("completeLead")}</p>
          <BookingWizard
            chosen={chosen}
            cover={chosen.cover ?? roomInfo?.cover ?? null}
            checkIn={checkIn}
            checkOut={checkOut}
            guests={guests}
            nights={nights}
            busy={busy}
            error={error}
            onBack={() => setStep("results")}
            onSubmit={(values) => void onSubmitBooking(values)}
          />
        </div>
      )}
    </div>
  );
}

/** Grey blocks shaped like what is coming, so the page never sits blank. */
function BookingSkeleton({
  label,
  variant,
}: {
  label: string;
  variant: "details" | "results";
}) {
  return (
    <div className="sk" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {variant === "details" ? (
        <div className="sk-details" aria-hidden="true">
          <div>
            <span className="sk-line sk-line--title" />
            <span className="sk-line sk-line--lead" />
            <span className="sk-field" />
            <span className="sk-field" />
            <span className="sk-field" />
            <span className="sk-btn" />
          </div>
          <div className="sk-card">
            <span className="sk-photo" />
            <span className="sk-line" />
            <span className="sk-line sk-line--short" />
            <span className="sk-line" />
          </div>
        </div>
      ) : (
        <div className="sk-results" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="sk-row">
              <span className="sk-photo" />
              <div>
                <span className="sk-line sk-line--title" />
                <span className="sk-line" />
                <span className="sk-line sk-line--short" />
              </div>
              <span className="sk-btn" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
