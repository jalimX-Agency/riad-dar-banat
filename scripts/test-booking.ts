/**
 * Booking logic test: availability, blocked dates, double-booking guard.
 * Creates test rows, checks results, then removes them. Run: npx tsx --env-file=.env scripts/test-booking.ts
 */
import { PrismaClient } from "@prisma/client";
import { createBooking, getAvailability } from "../src/lib/booking";

const db = new PrismaClient();
const d = (s: string) => new Date(`${s}T00:00:00.000Z`);

async function main() {
  const banat = await db.room.findUniqueOrThrow({ where: { slug: "banat" } });
  const patio = await db.room.findUniqueOrThrow({ where: { slug: "patio" } });

  // A confirmed booking on Banat 10→13 Dec, and the whole house blocked 24→26 Dec.
  const confirmed = await db.booking.create({
    data: {
      roomId: banat.id, guestName: "Test Confirmed", guestEmail: "test@example.com",
      checkIn: d("2026-12-10"), checkOut: d("2026-12-13"), guests: 2,
      totalPrice: 4800, depositDue: 960, currency: "MAD", status: "CONFIRMED", locale: "fr",
    },
  });
  const blocked = await db.blockedDate.create({ data: { roomId: null, startDate: d("2026-12-24"), endDate: d("2026-12-26"), reason: "test" } });

  const check = async (label: string, input: { checkIn: string; checkOut: string; guests: number }) => {
    const res = await getAvailability("fr", input);
    if (!res.ok) { console.log(label, "ERROR", res.error); return; }
    const b = res.rooms.find((r) => r.slug === "banat");
    const p = res.rooms.find((r) => r.slug === "patio");
    console.log(`${label}: nights=${res.nights} banat=${b?.available} (total ${b?.totalPrice}, deposit ${b?.depositDue}) patio=${p?.available}`);
  };

  await check("overlap Banat 11→12 (expect banat=false)", { checkIn: "2026-12-11", checkOut: "2026-12-12", guests: 2 });
  await check("departure day free 13→15 (expect banat=true)", { checkIn: "2026-12-13", checkOut: "2026-12-15", guests: 2 });
  await check("house blocked 24→25 (expect all=false)", { checkIn: "2026-12-24", checkOut: "2026-12-25", guests: 2 });
  await check("3 guests (expect only banat listed)", { checkIn: "2026-12-13", checkOut: "2026-12-15", guests: 3 });
  await check("past dates (expect error past)", { checkIn: "2026-11-01", checkOut: "2026-11-03", guests: 2 });

  const created = await createBooking({
    rooms: [{ roomId: patio.id, guests: 2 }], checkIn: "2026-12-13", checkOut: "2026-12-15",
    guestName: "Test Guest", guestEmail: "guest@example.com", guestPhone: "", notes: "", locale: "fr",
  });
  console.log("createBooking patio 13→15:", created);

  // Confirm it, then try to book the same nights again: must be refused.
  const mine = await db.booking.findFirstOrThrow({ where: { guestEmail: "guest@example.com" } });
  await db.booking.update({ where: { id: mine.id }, data: { status: "CONFIRMED" } });
  const again = await createBooking({
    rooms: [{ roomId: patio.id, guests: 2 }], checkIn: "2026-12-14", checkOut: "2026-12-16",
    guestName: "Test Other", guestEmail: "other@example.com", guestPhone: "", notes: "", locale: "fr",
  });
  console.log("double-book patio 14→16 (expect taken):", again);

  await db.booking.deleteMany({ where: { id: { in: [confirmed.id, mine.id] } } });
  await db.blockedDate.delete({ where: { id: blocked.id } });
  console.log("test rows cleaned");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
