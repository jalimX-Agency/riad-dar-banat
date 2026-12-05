import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const round2 = (n: number) => Math.round(n * 100) / 100;

async function main() {
  const settings = await db.siteSettings.findUnique({ where: { id: 1 } });
  if (!settings) throw new Error("no settings row");
  const rooms = await db.room.findMany({ where: { active: true }, orderBy: { order: "asc" } });
  for (const room of rooms) {
    const base = Number(room.basePrice);
    const extra = room.extraGuestPrice === null ? 0 : Number(room.extraGuestPrice);
    for (const guests of [2, 3]) {
      if (guests > room.maxAdults) continue;
      const nightly = round2(base + Math.max(0, guests - 2) * extra);
      const total = round2(nightly * 2);
      const deposit = round2(total * settings.depositRate);
      console.log(`${room.slug} guests=${guests} nightly=${nightly} total(2n)=${total} deposit=${deposit} ${room.currency}`);
    }
  }
  const sara = rooms.find((r) => r.slug === "sara");
  if (!sara || Number(sara.basePrice) !== 110 || Number(sara.extraGuestPrice) !== 20 || sara.currency !== "EUR") {
    throw new Error("SARA DATA WRONG");
  }
  const razane = rooms.find((r) => r.slug === "razane");
  if (!razane || Number(razane.basePrice) !== 85 || razane.maxAdults !== 2) throw new Error("RAZANE DATA WRONG");
  if (settings.depositRate !== 0.2 || settings.email !== "info@darbanat.com") throw new Error("SETTINGS WRONG");
  console.log("PRICING + SETTINGS OK");
}
main().then(() => db.$disconnect()).catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
