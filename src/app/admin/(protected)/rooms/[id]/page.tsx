import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { RoomForm, type RoomFormData } from "@/components/admin/RoomForm";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const TABS = ["infos", "photos", "equip", "textes"];

export default async function AdminRoomEdit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; err?: string; tab?: string }> }) {
  await requireUser();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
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
      <Link href="/admin/rooms" className="rm-back">
        <ChevronLeft aria-hidden="true" /> Toutes les chambres
      </Link>
      <header className="adm-pagehead">
        <div>
          <p className="adm-eyebrow">Chambre</p>
          <h1 className="adm-h1">{data.fr.name || room.slug}</h1>
        </div>
      </header>
      {sp.saved && (
        <p className="adm-alert adm-alert--ok" role="status">
          Chambre enregistrée. Le site est à jour.
        </p>
      )}
      {sp.err === "slug" && (
        <p className="adm-alert adm-alert--danger" role="alert">
          Cette adresse de page est vide ou déjà prise par une autre chambre : rien n’a été enregistré. Choisissez-en une autre dans « Réglages avancés ».
        </p>
      )}
      <RoomForm key={room.updatedAt.toISOString()} room={data} initialTab={TABS.includes(sp.tab ?? "") ? sp.tab : sp.err === "slug" ? "infos" : undefined} />
    </>
  );
}
