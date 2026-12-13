import type { RoomAvailability } from "@/lib/booking";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Price of one room for a party, from its availability line (same rule as the server: extra guests beyond 2, per night). */
export function roomStayTotal(room: Pick<RoomAvailability, "baseTotal" | "extraGuestPrice" | "nights">, guests: number): number {
  return round2(room.baseTotal + Math.max(0, guests - 2) * (room.extraGuestPrice ?? 0) * room.nights);
}

export const roomDeposit = (room: Pick<RoomAvailability, "depositRate">, total: number) => round2(total * room.depositRate);
