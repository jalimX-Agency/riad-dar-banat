"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StayBar } from "@/components/site/StayBar";
import {
  BookingWizard,
  stayDate,
  type PickedRoom,
  type StayTerms,
  type WizardValues,
} from "@/components/site/BookingWizard";
import { roomDeposit, roomStayTotal } from "@/lib/booking-price";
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

/** the search bar's limit when no single room is asked for: a group books several rooms */
const MAX_PARTY = 16;

export function BookingFlow({
  houseWhatsapp = "",
  terms = { depositPct: 20, checkInTime: "13:00", checkOutTime: "12:00" },
}: {
  houseWhatsapp?: string;
  /** from the site settings: the deposit share shown in every text, and the arrival/departure times */
  terms?: StayTerms;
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
  /** roomId → guests in that room; a large party picks several rooms */
  const [picked, setPicked] = useState<Record<string, number>>({});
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
    setPicked({});
    if (preselected) {
      setRoomUnavailable(false);
      setPicked({ [preselected.roomId]: Math.min(guests, preselected.maxAdults) });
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

  const maxGuests = roomInfo?.maxAdults ?? MAX_PARTY;
  const chosen: PickedRoom[] = rooms
    .filter((r) => picked[r.roomId])
    .map((r) => {
      const g = picked[r.roomId];
      const total = roomStayTotal(r, g);
      return { room: r, guests: g, total, deposit: roomDeposit(r, total) };
    });
  const pickedGuests = chosen.reduce((n, c) => n + c.guests, 0);
  const pickedTotal = chosen.reduce((n, c) => n + c.total, 0);
  const currency = chosen[0]?.room.currency ?? rooms[0]?.currency ?? "EUR";
  const biggestRoom = rooms.reduce((m, r) => Math.max(m, r.maxAdults), 0);

  function pick(room: RoomAvailability) {
    setPicked((p) => {
      const placed = Object.values(p).reduce((n, g) => n + g, 0);
      const left = guests - placed;
      return { ...p, [room.roomId]: Math.min(room.maxAdults, Math.max(1, left > 0 ? left : Math.min(2, room.maxAdults))) };
    });
  }
  function unpick(roomId: string) {
    setPicked((p) => {
      const next = { ...p };
      delete next[roomId];
      return next;
    });
  }
  const directEntry = Boolean(roomSlug && checkIn && checkOut);
  const directLoading =
    directEntry && step !== "details" && step !== "done" && !roomUnavailable;

  async function onSubmitBooking(values: WizardValues) {
    if (!chosen.length) return;
    setBusy(true);
    setError(null);
    const res = await submitBooking({
      rooms: chosen.map((c) => ({ roomId: c.room.roomId, guests: c.guests })),
      checkIn,
      checkOut,
      guestName: values.guestName,
      guestEmail: values.guestEmail,
      guestPhone: values.guestPhone,
      notes: values.notes,
      locale: locale === "en" || locale === "es" ? locale : "fr",
    });
    setBusy(false);
    if (!res.ok) {
      setError(t(`errors.${res.error}`));
      if (res.error === "taken") {
        setStep("results");
        void search();
      }
      return;
    }
    setReference(res.reference);
    setBookingPath(res.path);
    setStep("done");
  }

  if (step === "done" && chosen.length) {
    const deposit = chosen.reduce((n, c) => n + c.deposit, 0);
    const names = chosen.map((c) => c.room.name).join(" + ");
    const colon = locale === "fr" ? " : " : ": ";
    return (
      <div className="max-w-[68ch]">
        <h1 className="text-display-m" ref={doneRef} tabIndex={-1}>
          {t("doneTitle")}
        </h1>
        <p className="mt-6 text-lead">{t("doneLead", { pct: terms.depositPct })}</p>
        <div className="mt-10 grid gap-2 border-t border-line pt-6">
          {chosen.map((c) => (
            <p key={c.room.roomId}>
              <strong>{c.room.name}</strong> · {t("nights", { count: nights })} ·{" "}
              {t("adults", { count: c.guests })}
            </p>
          ))}
          <p>
            {t("arrival")}{colon}{stayDate(checkIn, locale, "long")} · {t("departure")}{colon}
            {stayDate(checkOut, locale, "long")}
          </p>
          <p>
            {t("total")}{colon}
            <strong>{formatPrice(pickedTotal, currency, locale)}</strong>{" "}
            · {t("deposit", { pct: terms.depositPct })}{colon}
            {formatPrice(deposit, currency, locale)} ·{" "}
            {t("balance")}{colon}
            {formatPrice(pickedTotal - deposit, currency, locale)}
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
                t("whatsappMsg", { reference, room: names, checkIn }),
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

      {step === "results" && !busy && guests > biggestRoom && biggestRoom > 0 && (
        <p className="mt-10 max-w-[60ch] text-lead">{t("groupHint", { count: guests })}</p>
      )}

      {step === "results" && !busy && (
        <div className={chosen.length ? "mt-12 grid gap-8 pb-32" : "mt-12 grid gap-8"}>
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
                {(() => {
                  const g = picked[room.roomId] ?? Math.min(guests, room.maxAdults);
                  const total = roomStayTotal(room, g);
                  return (
                    <>
                      <p className="mt-2 text-ink-muted">
                        {t("adults", { count: g })} ·{" "}
                        {formatPrice(total / Math.max(1, nights), room.currency, locale)}{" "}
                        {t("perNight")} ({t("capacity", { count: room.maxAdults })})
                      </p>
                      <p className="mt-4">
                        {t("stayPrice")} ({t("nights", { count: nights })})
                        {locale === "fr" ? " : " : ": "}
                        <strong className="text-accent-text tabular-nums">
                          {formatPrice(total, room.currency, locale)}
                        </strong>
                      </p>
                      <p className="text-ink-muted">
                        {t("deposit", { pct: terms.depositPct })} :{" "}
                        {formatPrice(roomDeposit(room, total), room.currency, locale)}
                      </p>
                    </>
                  );
                })()}
              </div>
              <div className="flex flex-col items-start gap-3">
                {room.available && picked[room.roomId] ? (
                  <>
                    <span className="font-semibold text-accent-text">
                      {t("roomPicked")}
                    </span>
                    <label className="db-pick-guests">
                      <span>{t("guestsInRoom")}</span>
                      <select
                        value={picked[room.roomId]}
                        onChange={(e) =>
                          setPicked((p) => ({ ...p, [room.roomId]: Number(e.target.value) }))
                        }
                      >
                        {Array.from({ length: room.maxAdults }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {t("adults", { count: n })}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="db-btn db-btn--line"
                      onClick={() => unpick(room.roomId)}
                    >
                      {t("removeRoom")}
                    </button>
                  </>
                ) : room.available ? (
                  <>
                    <span className="font-semibold text-accent-text">
                      {t("available")}
                    </span>
                    <button
                      type="button"
                      className={chosen.length ? "db-btn db-btn--line" : "db-btn db-btn--main"}
                      onClick={() => pick(room)}
                    >
                      {chosen.length ? t("addRoom") : t("choose")}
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

      {step === "results" && !busy && chosen.length > 0 && (
        <div className="db-pickbar" role="region" aria-label={t("selectionLabel")}>
          <p>
            <strong>{t("roomsCount", { count: chosen.length })}</strong>
            <span>
              {t("adults", { count: pickedGuests })}
              {pickedGuests < guests && ` · ${t("guestsLeft", { count: guests - pickedGuests })}`}
            </span>
          </p>
          <p className="db-pickbar-total tabular-nums">{formatPrice(pickedTotal, currency, locale)}</p>
          <button type="button" className="db-btn db-btn--main" onClick={() => setStep("details")}>
            {t("continue")}
          </button>
        </div>
      )}

      {step === "details" && chosen.length > 0 && (
        <div className="mt-4">
          <h1 className="db-wizard-heading">{t("completeTitle")}</h1>
          <p className="db-wizard-lead">{t("completeLead", { pct: terms.depositPct })}</p>
          <BookingWizard
            picked={chosen}
            cover={chosen[0].room.cover ?? roomInfo?.cover ?? null}
            checkIn={checkIn}
            checkOut={checkOut}
            nights={nights}
            busy={busy}
            error={error}
            onBack={() => setStep("results")}
            terms={terms}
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
