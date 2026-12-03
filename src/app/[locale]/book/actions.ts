"use server";

import { after } from "next/server";
import { createBooking, getAvailability, type BookingInput, type StayInput } from "@/lib/booking";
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
    return { ok: true as const, reference: result.reference };
  }
  return result;
}
