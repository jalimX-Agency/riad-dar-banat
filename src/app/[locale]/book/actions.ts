"use server";

import { after } from "next/server";
import { createBooking, getAvailability, type BookingInput, type StayInput } from "@/lib/booking";
import { getRooms } from "@/lib/rooms";
import { sendBookingEmails } from "@/lib/mail";

/** Availability is queried only here, after the guest submits dates (README rule). */
export async function checkAvailability(locale: string, input: StayInput) {
  return getAvailability(locale, input);
}

export async function submitBooking(input: BookingInput) {
  const result = await createBooking(input);
  if (result.ok) {
    const email = result.email;
    after(async () => {
      await sendBookingEmails(email);
    });
    return { ok: true as const, reference: result.reference, path: result.path };
  }
  return result;
}

/** Room summary for the direct "book this room" flow (one booking system). */
export async function getRoomForBooking(locale: string, slug: string) {
  const rooms = await getRooms(locale);
  const room = rooms.find((r) => r.slug === slug);
  if (!room) return null;
  return {
    slug: room.slug,
    name: room.name,
    cover: room.cover,
    basePrice: room.basePrice,
    extraGuestPrice: room.extraGuestPrice,
    currency: room.currency,
    maxAdults: room.maxAdults,
  };
}
