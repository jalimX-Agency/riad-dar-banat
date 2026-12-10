"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { RoomRow } from "@/components/site/RoomRow";
import type { RoomView } from "@/lib/rooms";

type Sort = "recommended" | "priceAsc" | "priceDesc" | "sizeDesc";

export type StayInfo = {
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  available: Record<string, { available: boolean; totalPrice: number; depositDue: number }>;
};

/** With readDates, dates in the URL are checked live; the page around it stays cached. */
export function RoomsFilter({ rooms, locale, readDates }: { rooms: RoomView[]; locale: string; readDates?: boolean }) {
  return readDates ? <RoomsWithDates rooms={rooms} locale={locale} /> : <RoomsList rooms={rooms} locale={locale} />;
}

function RoomsWithDates({ rooms, locale }: { rooms: RoomView[]; locale: string }) {
  const sp = useSearchParams();
  const query = sp.get("checkIn") && sp.get("checkOut") ? `checkIn=${sp.get("checkIn")}&checkOut=${sp.get("checkOut")}&guests=${sp.get("guests") ?? 2}&locale=${locale}` : "";
  const [stay, setStay] = useState<StayInfo | null>(null);
  const [loading, setLoading] = useState(!!query);
  useEffect(() => {
    if (!query) return setStay(null);
    let live = true;
    setLoading(true);
    fetch(`/api/availability?${query}`)
      .then((r) => r.json())
      .then((d: { ok: boolean; stay?: StayInfo }) => live && setStay(d.ok && d.stay ? d.stay : null))
      .catch(() => live && setStay(null))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [query]);
  return <RoomsList rooms={rooms} locale={locale} stay={stay} loading={loading} />;
}

function RoomsList({ rooms, locale, stay, loading }: { rooms: RoomView[]; locale: string; stay?: StayInfo | null; loading?: boolean }) {
  const t = useTranslations("rooms");
  const tRoom = useTranslations("room");
  const [guests, setGuests] = useState(0);
  const [budget, setBudget] = useState(0);
  const [size, setSize] = useState(0);
  const [sort, setSort] = useState<Sort>("recommended");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    // Base price covers up to 2 guests; each guest beyond adds extraGuestPrice
    // (same rule as the room row's "price for N guests" line).
    const priceFor = (r: RoomView) => r.basePrice + (guests > 2 ? (r.extraGuestPrice ?? 0) * (guests - 2) : 0);
    const list = rooms.filter((r) => {
      if (guests > 0 && r.maxAdults < guests) return false;
      if (budget > 0 && priceFor(r) > budget) return false;
      if (size > 0 && (r.sizeM2 ?? 0) !== size) return false;
      return true;
    });
    if (sort === "priceAsc") return [...list].sort((a, b) => priceFor(a) - priceFor(b));
    if (sort === "priceDesc") return [...list].sort((a, b) => priceFor(b) - priceFor(a));
    if (sort === "sizeDesc") return [...list].sort((a, b) => (b.sizeM2 ?? 0) - (a.sizeM2 ?? 0));
    return list;
  }, [rooms, guests, budget, size, sort, stay]);

  const reset = () => {
    setGuests(0);
    setBudget(0);
    setSize(0);
    setSort("recommended");
  };
  const active = guests > 0 || budget > 0 || size > 0 || sort !== "recommended";

  const chip = (on: boolean) => (on ? "db-filter-chip is-on" : "db-filter-chip");

  return (
    <>
      {stay && (
        <div className="db-stay-banner">
          <div>
            <strong>{t("stayTitle")}</strong>
            <span>{t("stayLine", { checkIn: stay.checkIn, checkOut: stay.checkOut, nights: stay.nights, guests: stay.guests })}</span>
          </div>
          <Link className="db-stay-clear" href="/rooms">
            {t("stayClear")}
          </Link>
        </div>
      )}
    <div className="db-rooms-layout">
      <button type="button" className="db-filter-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {t("filters")} {active ? "•" : ""} {open ? "▴" : "▾"}
      </button>
      <aside className={open ? "db-filter-side is-open" : "db-filter-side"}>
        <div className="db-filter-head">
          <h2>{t("filters")}</h2>
          {active && (
            <button type="button" className="db-filter-reset" onClick={reset}>
              {t("filterReset")}
            </button>
          )}
        </div>

        <div className="db-filter-group">
          <h3>{t("filterGuests")}</h3>
          <div className="db-filter-chips">
            <button type="button" className={chip(guests === 0)} onClick={() => setGuests(0)}>{t("filterAll")}</button>
            <button type="button" className={chip(guests === 2)} onClick={() => setGuests(2)}>2</button>
            <button type="button" className={chip(guests === 3)} onClick={() => setGuests(3)}>3+</button>
          </div>
        </div>

        <div className="db-filter-group">
          <h3>{t("filterBudget")}</h3>
          <div className="db-filter-chips">
            <button type="button" className={chip(budget === 0)} onClick={() => setBudget(0)}>{t("filterAll")}</button>
            <button type="button" className={chip(budget === 90)} onClick={() => setBudget(90)}>≤ 90 €</button>
            <button type="button" className={chip(budget === 110)} onClick={() => setBudget(110)}>≤ 110 €</button>
            <button type="button" className={chip(budget === 130)} onClick={() => setBudget(130)}>≤ 130 €</button>
          </div>
        </div>

        <div className="db-filter-group">
          <h3>{t("filterSize")}</h3>
          <div className="db-filter-chips">
            <button type="button" className={chip(size === 0)} onClick={() => setSize(0)}>{t("filterAll")}</button>
            <button type="button" className={chip(size === 20)} onClick={() => setSize(20)}>20 m²</button>
            <button type="button" className={chip(size === 30)} onClick={() => setSize(30)}>30 m²</button>
          </div>
        </div>

        <div className="db-filter-group">
          <h3>{t("filterSort")}</h3>
          <select className="db-filter-select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="recommended">{t("sortRecommended")}</option>
            <option value="priceAsc">{t("sortPriceAsc")}</option>
            <option value="priceDesc">{t("sortPriceDesc")}</option>
            <option value="sizeDesc">{t("sortSizeDesc")}</option>
          </select>
        </div>

        <p className="db-filter-count" aria-live="polite">{loading ? tRoom("checking") : stay ? t("availableCount", { count: filtered.filter((r) => stay.available[r.slug]?.available).length }) : t("filterCount", { count: filtered.length })}</p>
      </aside>

      <div className="db-roomrows">
        {(stay ? filtered.filter((r) => stay.available[r.slug]?.available) : filtered).map((room) => (
          <RoomRow key={room.id} room={room} locale={locale} stay={stay ?? undefined} />
        ))}
        {stay && filtered.filter((r) => !stay.available[r.slug]?.available).map((room) => (
          <RoomRow key={room.id} room={room} locale={locale} stay={stay} booked />
        ))}
        {filtered.length === 0 && (
          <div className="db-filter-empty">
            <p>{stay ? t("stayNone") : t("filterEmpty")}</p>
            <button type="button" className="db-filter-reset" onClick={reset}>{t("filterReset")}</button>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
