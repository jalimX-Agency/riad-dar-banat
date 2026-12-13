import { NextResponse, type NextRequest } from "next/server";
import { getAvailability } from "@/lib/booking";

/**
 * Live availability for the rooms list. The list page itself is cached (ISR);
 * only a visitor who picked dates reaches the database, through this route.
 */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const checkIn = p.get("checkIn") ?? "";
  const checkOut = p.get("checkOut") ?? "";
  const locale = ["fr", "en", "es"].includes(p.get("locale") ?? "") ? (p.get("locale") as string) : "fr";
  const guests = Math.min(20, Math.max(1, Number(p.get("guests")) || 2));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn) || !/^\d{4}-\d{2}-\d{2}$/.test(checkOut)) return NextResponse.json({ ok: false }, { status: 400 });
  const av = await getAvailability(locale, { checkIn, checkOut, guests });
  if (!av.ok) return NextResponse.json({ ok: false, error: av.error }, { status: 200, headers: { "Cache-Control": "no-store" } });
  // The booking page needs the full room lines (id, name, cover, prices).
  if (p.get("full") === "1") return NextResponse.json({ ok: true, nights: av.nights, rooms: av.rooms }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(
    {
      ok: true,
      stay: {
        checkIn,
        checkOut,
        guests,
        nights: av.nights,
        available: Object.fromEntries(av.rooms.map((r) => [r.slug, { available: r.available && r.fits, totalPrice: r.totalPrice, depositDue: r.depositDue }])),
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
