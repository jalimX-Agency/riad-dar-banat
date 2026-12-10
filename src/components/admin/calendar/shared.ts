import type { CalBooking } from "@/lib/admin/control-calendar";

export const DAY = 86_400_000;
export const idx = (from: string, iso: string) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);
export const nf = new Intl.NumberFormat("fr-FR");
export const money = (n: number, currency: string) => `${nf.format(n)} ${currency === "EUR" ? "€" : currency}`;
export const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)).replace(".", "");
export const weekday = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)).replace(".", "");
export const nextDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
export const isWeekend = (iso: string) => {
  const wd = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return wd === 0 || wd === 6;
};

export const STATUS: Record<CalBooking["status"], { label: string; cls: string }> = {
  REQUESTED: { label: "En attente", cls: "is-req" },
  PAYMENT_PENDING: { label: "Paiement en attente", cls: "is-pay" },
  PAYMENT_REVIEW: { label: "Paiement en vérification", cls: "is-rev" },
  CONFIRMED: { label: "Confirmée", cls: "is-conf" },
};

export const PRICE_LIMITS: [number, number] = [10, 10_000];
export const MIN_LIMITS: [number, number] = [1, 30];

export type Selection = { roomIds: string[]; from: string; to: string };
