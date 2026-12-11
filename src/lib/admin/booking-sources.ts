export const BOOKING_SOURCES = [
  { key: "direct", label: "Site direct" },
  { key: "booking", label: "Booking.com" },
  { key: "airbnb", label: "Airbnb" },
  { key: "expedia", label: "Expedia" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "phone", label: "Téléphone" },
  { key: "walkin", label: "Sur place" },
  { key: "other", label: "Autre" },
] as const;

export const sourceLabel = (key: string) => BOOKING_SOURCES.find((s) => s.key === key)?.label ?? key;
export const isSource = (key: string) => BOOKING_SOURCES.some((s) => s.key === key);

/** Platforms that collect the payment themselves: no deposit to ask, no balance shown as due on site. */
export const OTA_SOURCES: Record<string, string> = { booking: "Booking.com", airbnb: "Airbnb", expedia: "Expedia" };
