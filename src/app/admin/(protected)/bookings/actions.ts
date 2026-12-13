"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { updateBookingStatus } from "@/lib/admin/booking-status";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function setBookingStatus(form: FormData) {
  await requireUser();
  const status = str(form, "status");
  if (!["CONFIRMED", "CANCELLED", "REQUESTED", "PAYMENT_PENDING", "PAYMENT_REVIEW"].includes(status)) redirect("/admin/bookings");
  await updateBookingStatus(str(form, "id"), status as never);
  const back = str(form, "back");
  redirect(back.startsWith("/admin/") ? back : "/admin/bookings");
}

/** The guest's private page link, for the owner to send by WhatsApp. Signed-in admins only. */
export async function guestBookingLink(id: string): Promise<string> {
  await requireUser();
  const { db } = await import("@/lib/db");
  const { bookingUrl } = await import("@/lib/booking-access");
  const b = await db.booking.findUnique({ where: { id }, select: { id: true, locale: true } });
  return b ? bookingUrl(b.id, b.locale) : "";
}

export type BulkResult = { done: string[]; failed: { id: string; error: string }[] };

/** Cancel several bookings at once (each guest with an e-mail is told, the nights become free). */
export async function cancelBookings(ids: string[]): Promise<BulkResult> {
  await requireUser();
  const { revalidatePath } = await import("next/cache");
  const out: BulkResult = { done: [], failed: [] };
  // one by one: each cancellation sends its own e-mail and frees its own nights
  for (const id of ids.slice(0, 200)) {
    try {
      await updateBookingStatus(id, "CANCELLED");
      out.done.push(id);
    } catch (e) {
      out.failed.push({ id, error: e instanceof Error ? e.message : "Annulation impossible." });
    }
  }
  revalidatePath("/admin", "layout");
  return out;
}

/** Delete cancelled bookings for good; any other status is refused and left as it is. */
export async function deleteBookings(ids: string[]): Promise<BulkResult> {
  await requireUser();
  const { db } = await import("@/lib/db");
  const { deleteProof } = await import("@/lib/proofs");
  const { revalidatePath } = await import("next/cache");
  const { groupIds } = await import("@/lib/booking-group");
  const list = ids.slice(0, 200);
  const cancelled = await db.booking.findMany({ where: { id: { in: list }, status: "CANCELLED" }, select: { id: true } });
  const ok = cancelled.map((b) => b.id);
  // a reservation of several rooms goes as a whole: its other cancelled rooms too
  const siblings = (await Promise.all(ok.map(groupIds))).flat();
  const gone = (await db.booking.findMany({ where: { id: { in: [...new Set([...ok, ...siblings])] }, status: "CANCELLED" }, select: { id: true } })).map((b) => b.id);
  if (gone.length) {
    await db.booking.deleteMany({ where: { id: { in: gone }, status: "CANCELLED" } });
    await Promise.all(gone.map((id) => deleteProof(id).catch(() => undefined)));
  }
  revalidatePath("/admin", "layout");
  const okSet = new Set(ok);
  return {
    done: ok,
    failed: list.filter((id) => !okSet.has(id)).map((id) => ({ id, error: "Seule une réservation annulée peut être supprimée." })),
  };
}
