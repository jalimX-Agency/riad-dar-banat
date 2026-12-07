import Link from "next/link";
import { notFound } from "next/navigation";
import { RoomForm, type RoomFormData } from "@/components/admin/RoomForm";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

export default async function AdminRoomEdit({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const room = await db.room.findUnique({ where: { id }, include: { translations: true } });
  if (!room) notFound();
  const tr = (locale: string) => {
    const t = room.translations.find((x) => x.locale === locale);
    return { name: t?.name ?? "", tagline: t?.tagline ?? "", description: t?.description ?? "", view: t?.view ?? "", beds: t?.beds ?? "" };
  };
  const data: RoomFormData = {
    id: room.id,
    slug: room.slug,
    order: room.order,
    basePrice: Number(room.basePrice),
    extraGuestPrice: room.extraGuestPrice === null ? null : Number(room.extraGuestPrice),
    currency: room.currency,
    maxAdults: room.maxAdults,
    floor: room.floor,
    sizeM2: room.sizeM2,
    breakfastIncluded: room.breakfastIncluded,
    active: room.active,
    amenities: room.amenities,
    images: room.images,
    coverImage: room.coverImage,
    fr: tr("fr"),
    en: tr("en"),
    es: tr("es"),
  };
  return (
    <>
      <p>
        <Link href="/admin/rooms" className="db-btn db-btn--text">
          Toutes les chambres
        </Link>
      </p>
      <h1 className="mt-4 text-display-m">{data.fr.name || room.slug}</h1>
      <div className="mt-8">
        <RoomForm room={data} />
      </div>
    </>
  );
}
