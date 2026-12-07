"use server";

import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/admin/guard";
import { AMENITIES } from "@/lib/amenities";
import { db } from "@/lib/db";
import { ROOMS_TAG } from "@/lib/rooms";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const num = (form: FormData, key: string, fallback = 0) => {
  const n = Number(form.get(key));
  return Number.isFinite(n) ? n : fallback;
};

export async function createRoom() {
  await requireUser();
  const count = await db.room.count();
  const room = await db.room.create({
    data: {
      slug: `chambre-${Date.now().toString(36)}`,
      order: count + 1,
      basePrice: 0,
      currency: "MAD",
      maxAdults: 2,
      amenities: [],
      images: [],
      active: false,
    },
  });
  redirect(`/admin/rooms/${room.id}`);
}

export async function saveRoom(form: FormData) {
  await requireUser();
  const id = str(form, "id");
  const slug = str(form, "slug").toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const images = form.getAll("images").map(String).filter(Boolean);
  const cover = str(form, "cover") || images[0] || null;
  const amenities = AMENITIES.map((a) => a.key).filter((key) => form.get(`amenity-${key}`) === "on");
  const sizeRaw = str(form, "sizeM2");
  const extraRaw = str(form, "extraGuestPrice");

  await db.room.update({
    where: { id },
    data: {
      slug,
      order: num(form, "order"),
      basePrice: num(form, "basePrice"),
      extraGuestPrice: extraRaw ? num(form, "extraGuestPrice") : null,
      currency: str(form, "currency") || "EUR",
      maxAdults: Math.max(1, num(form, "maxAdults", 2)),
      floor: num(form, "floor"),
      sizeM2: sizeRaw ? num(form, "sizeM2") : null,
      breakfastIncluded: form.get("breakfastIncluded") === "on",
      active: form.get("active") === "on",
      amenities,
      images,
      coverImage: cover,
    },
  });
  for (const locale of ["fr", "en", "es"] as const) {
    const data = {
      name: str(form, `${locale}-name`),
      tagline: str(form, `${locale}-tagline`),
      description: str(form, `${locale}-description`),
      view: str(form, `${locale}-view`),
      beds: str(form, `${locale}-beds`),
    };
    await db.roomTranslation.upsert({
      where: { roomId_locale: { roomId: id, locale } },
      update: data,
      create: { roomId: id, locale, ...data },
    });
  }
  revalidateTag(ROOMS_TAG);
  redirect("/admin/rooms");
}

export async function deleteRoom(form: FormData) {
  await requireUser();
  const id = str(form, "id");
  const bookings = await db.booking.count({ where: { roomId: id } });
  if (bookings > 0) {
    // Keep history: a room with bookings is deactivated, never deleted.
    await db.room.update({ where: { id }, data: { active: false } });
  } else {
    await db.room.delete({ where: { id } });
  }
  revalidateTag(ROOMS_TAG);
  redirect("/admin/rooms");
}
