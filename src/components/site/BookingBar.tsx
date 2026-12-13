"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { StayBar } from "@/components/site/StayBar";

/**
 * Static bar: it queries nothing until the guest submits dates,
 * so the page stays cached and the database stays asleep.
 */
export function BookingBar({ roomSlug }: { roomSlug?: string }) {
  const t = useTranslations("book");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [checkIn, setCheckIn] = useState(searchParams.get("checkIn") ?? "");
  const [checkOut, setCheckOut] = useState(searchParams.get("checkOut") ?? "");
  const [guests, setGuests] = useState(() => {
    const g = Number(searchParams.get("guests"));
    return Number.isFinite(g) && g >= 1 && g <= 6 ? g : 2;
  });

  const nights =
    checkIn && checkOut ? Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000) : 0;

  // As soon as both dates are chosen, go straight to the filtered rooms.
  const initial = useRef({ checkIn, checkOut, guests });
  useEffect(() => {
    if (!checkIn || !checkOut || nights < 1) return;
    if (checkIn === initial.current.checkIn && checkOut === initial.current.checkOut && guests === initial.current.guests) return;
    const params = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
    if (roomSlug) params.set("room", roomSlug);
    router.push(`/rooms?${params.toString()}`);
  }, [checkIn, checkOut, guests, nights, roomSlug, router]);

  const go = () => {
    const params = new URLSearchParams({ checkIn, checkOut, guests: String(guests) });
    if (roomSlug) params.set("room", roomSlug);
    router.push(`/rooms?${params.toString()}`);
  };

  return (
    <StayBar
      checkIn={checkIn}
      checkOut={checkOut}
      onDates={(ci, co) => {
        setCheckIn(ci);
        setCheckOut(co);
      }}
      guests={guests}
      onGuests={setGuests}
      maxGuests={16}
      submitLabel={t("seeFreeRooms")}
      submitNote={nights > 0 ? t("nights", { count: nights }) : undefined}
      disabled={!checkIn || !checkOut}
      onSubmit={go}
    />
  );
}
