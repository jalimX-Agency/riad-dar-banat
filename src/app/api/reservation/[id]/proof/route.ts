import { NextResponse, after } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { verifyBookingToken } from "@/lib/booking-access";
import { saveProof, sniffType } from "@/lib/proofs";
import { updateBookingStatus } from "@/lib/admin/booking-status";
import { houseNotifyEmail, sendMail } from "@/lib/mail";

export const dynamic = "force-dynamic";
const MAX_BYTES = 8 * 1024 * 1024;
const OPEN = ["PAYMENT_PENDING", "PAYMENT_REVIEW"];

/**
 * The guest sends the proof of the deposit transfer from their private booking page.
 * Accepted while the deposit is due or under review (a new file replaces the old one).
 * The booking moves to "payment under review" and the house is told by e-mail.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const form = await request.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  if (!form || !verifyBookingToken(id, token)) return NextResponse.json({ error: "not-found" }, { status: 404 });

  const booking = await db.booking.findUnique({
    where: { id },
    select: { id: true, status: true, guestName: true, guestEmail: true, checkIn: true, checkOut: true, depositDue: true, currency: true, room: { select: { slug: true, translations: { where: { locale: "fr" }, select: { name: true } } } } },
  });
  if (!booking) return NextResponse.json({ error: "not-found" }, { status: 404 });
  if (!OPEN.includes(booking.status)) return NextResponse.json({ error: "closed" }, { status: 409 });

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "file" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "size" }, { status: 413 });
  const body = new Uint8Array(await file.arrayBuffer());
  const type = sniffType(body);
  if (!type) return NextResponse.json({ error: "type" }, { status: 415 });

  try {
    await saveProof(id, body, type, file.name || "preuve");
  } catch {
    return NextResponse.json({ error: "storage" }, { status: 503 });
  }
  if (booking.status === "PAYMENT_PENDING") await updateBookingStatus(id, "PAYMENT_REVIEW");
  revalidatePath("/admin", "layout");

  after(async () => {
    const ref = id.slice(-8).toUpperCase();
    const room = booking.room.translations[0]?.name ?? booking.room.slug;
    const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
    await sendMail(
      await houseNotifyEmail(),
      `Preuve d’acompte reçue — ${booking.guestName} — réf. ${ref}`,
      [
        `${booking.guestName} a envoyé la preuve de son virement d’acompte.`,
        ``,
        `Chambre : ${room}`,
        `Séjour : ${booking.checkIn.toISOString().slice(0, 10)} → ${booking.checkOut.toISOString().slice(0, 10)}`,
        `Acompte attendu : ${Number(booking.depositDue)} ${booking.currency}`,
        ``,
        `La réservation est passée en « paiement en vérification ». Vérifiez le virement, puis confirmez :`,
        `${site}/admin/bookings?booking=${id}`,
      ].join("\n"),
      booking.guestEmail || undefined,
    );
  });

  return NextResponse.json({ ok: true });
}
