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
      <Link href="/admin/rooms" className="db-adm-back">← Toutes les chambres</Link>
      <div className="db-adm-top" style={{ marginTop: 10 }}>
        <div>
          <p className="db-adm-date">{data.basePrice} {data.currency} / nuit{data.sizeM2 ? ` · ${data.sizeM2} m²` : ""} · {data.maxAdults} voyageur(s)</p>
          <h1 className="db-adm-h1">{data.fr.name || room.slug}</h1>
        </div>
        <span className={`db-adm-pill ${data.active ? "db-adm-pill--conf" : "db-adm-pill--can"}`}>{data.active ? "En ligne" : "Hors ligne"}</span>
      </div>
      <RoomForm room={data} />
    </>
  );
}
