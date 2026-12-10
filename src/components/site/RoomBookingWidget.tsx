"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { DateRangePicker } from "@/components/site/DateRangePicker";
import { formatPrice } from "@/lib/format";
import { checkAvailability } from "@/app/[locale]/book/actions";

type Props = {
  slug: string;
  maxAdults: number;
  currency: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
  /** Take the dates from the URL (?checkIn=&checkOut=&guests=), so the page can stay cached. */
  readDates?: boolean;
};

export function RoomBookingWidget(props: Props) {
  return props.readDates ? <WidgetFromUrl {...props} /> : <Widget {...props} />;
}

function WidgetFromUrl(props: Props) {
  const sp = useSearchParams();
  return <Widget {...props} initialCheckIn={sp.get("checkIn") ?? ""} initialCheckOut={sp.get("checkOut") ?? ""} initialGuests={Number(sp.get("guests")) || 2} />;
}

function Widget({ slug, maxAdults, currency, initialCheckIn = "", initialCheckOut = "", initialGuests = 2 }: Props) {
  const locale = useLocale();
  const t = useTranslations("book");
  const tRoom = useTranslations("room");
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(Math.min(maxAdults, Math.max(1, initialGuests)));
  const [state, setState] = useState<"idle" | "checking" | "available" | "unavailable" | "error">("idle");
  const [total, setTotal] = useState(0);
  const [deposit, setDeposit] = useState(0);
  const [nights, setNights] = useState(0);

  useEffect(() => {
    if (!checkIn || !checkOut) {
      setState("idle");
      return;
    }
    let cancelled = false;
    setState("checking");
    const attempt = async (tries: number): Promise<Awaited<ReturnType<typeof checkAvailability>>> => {
      try {
        return await checkAvailability(locale, { checkIn, checkOut, guests });
      } catch (e) {
        if (tries < 2) {
          await new Promise((r) => setTimeout(r, 1500));
          return attempt(tries + 1);
        }
        throw e;
      }
    };
    attempt(0)
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) {
          setState("error");
          return;
        }
        const room = res.rooms.find((r) => r.slug === slug);
        if (room?.available) {
          setTotal(room.totalPrice);
          setDeposit(room.depositDue);
          setNights(res.nights);
          setState("available");
        } else {
          setState("unavailable");
        }
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [checkIn, checkOut, guests, locale, slug]);

  return (
    <div className="db-room-widget">
      <DateRangePicker
        checkIn={checkIn}
        checkOut={checkOut}
        onChange={(ci, co) => {
          setCheckIn(ci);
          setCheckOut(co);
        }}
        labels={{ arrival: t("arrival"), departure: t("departure"), placeholder: t("selectDates") }}
        locale={locale}
      />
      <label className="db-room-widget-guests">
        <span>{t("guests")}</span>
        <select value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
          {Array.from({ length: maxAdults }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {t("adults", { count: n })}
            </option>
          ))}
        </select>
      </label>

      {state === "idle" && <p className="db-room-widget-hint">{tRoom("pickDates")}</p>}
      {state === "checking" && <p className="db-room-widget-hint">{tRoom("checking")}</p>}
      {state === "available" && (
        <p className="db-room-widget-ok">
          {tRoom("availableFor", { nights, total: formatPrice(total, currency, locale), deposit: formatPrice(deposit, currency, locale) })}
        </p>
      )}
      {state === "unavailable" && <p className="db-room-widget-no">{tRoom("unavailable")}</p>}
      {state === "error" && <p className="db-room-widget-no">{tRoom("unavailable")}</p>}

      {state === "available" ? (
        <Link href={`/book?room=${slug}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`} className="db-btn db-btn--main db-booking-cta">
          {tRoom("book")}
        </Link>
      ) : (
        <button type="button" className="db-btn db-btn--main db-booking-cta" disabled>
          {tRoom("book")}
        </button>
      )}
    </div>
  );
}
