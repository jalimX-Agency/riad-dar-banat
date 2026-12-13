"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { BookingDialog, type AdminBooking, type DialogRoom } from "./BookingDialog";
import { BookingRowsProvider } from "./rows";
import { findReservation } from "./group";

type Ctx = { open: (id: string) => void; create: () => void };
const BookingWindowCtx = createContext<Ctx | null>(null);

/** Holds the booking window for a server-rendered page: rows open it with <OpenBooking>, the header with <NewBookingButton>. */
export function BookingWindowHost({
  bookings,
  rooms,
  depositRate,
  today,
  initial,
  children,
}: {
  bookings: AdminBooking[];
  rooms: DialogRoom[];
  depositRate: number;
  today: string;
  /** booking id to open on load, or "new" */
  initial?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [win, setWin] = useState<string | null>(initial ?? null);
  const open = useCallback((id: string) => setWin(id), []);
  const create = useCallback(() => setWin("new"), []);
  const ctx = useMemo(() => ({ open, create }), [open, create]);
  const rows = useMemo(() => bookings.map((b) => ({ id: b.id, guest: b.guest, status: b.status })), [bookings]);
  const booking = win && win !== "new" ? findReservation(bookings, win) : undefined;
  const close = () => {
    setWin(null);
    // drop ?booking= / ?new= so a reload doesn't reopen the window
    const url = new URL(window.location.href);
    if (url.searchParams.has("booking") || url.searchParams.has("new")) {
      url.searchParams.delete("booking");
      url.searchParams.delete("new");
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  };
  const common = { rooms, depositRate, today, onClose: close, onChanged: () => router.refresh() };

  return (
    <BookingWindowCtx.Provider value={ctx}>
      <BookingRowsProvider rows={rows}>
        {children}
        {win === "new" && <BookingDialog mode="create" {...common} />}
        {booking && <BookingDialog key={booking.id} mode="view" booking={booking} {...common} />}
      </BookingRowsProvider>
    </BookingWindowCtx.Provider>
  );
}

const useWindow = () => {
  const ctx = useContext(BookingWindowCtx);
  if (!ctx) throw new Error("BookingWindowHost missing");
  return ctx;
};

export function OpenBooking({ id, className, children, label }: { id: string; className?: string; children: React.ReactNode; label?: string }) {
  const { open } = useWindow();
  return (
    <button type="button" className={className} aria-label={label} onClick={() => open(id)}>
      {children}
    </button>
  );
}

export function NewBookingButton() {
  const { create } = useWindow();
  return (
    <button type="button" className="adm-btn adm-btn--primary" onClick={create}>
      <Plus aria-hidden="true" /> Nouvelle réservation
    </button>
  );
}
