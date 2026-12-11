import Link from "next/link";
import { BedDouble, ExternalLink, ImageOff, Plus } from "lucide-react";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { todayMarrakech } from "@/lib/rates";
import { createRoom, deleteRoom, toggleRoom } from "./actions";

export const dynamic = "force-dynamic";

const nf = new Intl.NumberFormat("fr-FR");
const price = (n: number, c: string) => `${nf.format(n)} ${c === "EUR" ? "€" : c}`;

/** Every room with what the owner checks first: online or not, price, capacity, photos, upcoming stays. */
export default async function AdminRooms() {
  await requireUser();
  const today = todayMarrakech();
  const rooms = await db.room.findMany({
    orderBy: { order: "asc" },
    select: {
      id: true,
      slug: true,
      active: true,
      basePrice: true,
      extraGuestPrice: true,
      currency: true,
      maxAdults: true,
      sizeM2: true,
      images: true,
      coverImage: true,
      translations: { where: { locale: { in: ["fr", "en", "es"] } }, select: { locale: true, name: true, description: true } },
      _count: { select: { bookings: true } },
      bookings: { where: { status: { not: "CANCELLED" }, checkOut: { gt: today } }, select: { id: true } },
    },
  });
  const online = rooms.filter((r) => r.active).length;

  return (
    <>
      <header className="adm-pagehead">
        <div>
          <p className="adm-eyebrow">
            {online} en ligne · {rooms.length} au total
          </p>
          <h1 className="adm-h1">Chambres</h1>
        </div>
        <form action={createRoom}>
          <button type="submit" className="adm-btn adm-btn--primary">
            <Plus aria-hidden="true" /> Nouvelle chambre
          </button>
        </form>
      </header>

      {rooms.length === 0 ? (
        <section className="adm-panel rm-empty">
          <BedDouble aria-hidden="true" />
          <p>Aucune chambre pour le moment. Créez la première : elle reste hors ligne tant que vous ne la publiez pas.</p>
        </section>
      ) : (
        <ul className="rm-list">
          {rooms.map((room) => {
            const fr = room.translations.find((t) => t.locale === "fr");
            const name = fr?.name || room.slug;
            const cover = mediaUrl(room.coverImage ?? room.images[0]);
            // what is missing before the room sells well on the site
            const missing = [
              !room.images.length && "photos",
              Number(room.basePrice) <= 0 && "prix",
              ...(["fr", "en", "es"] as const).filter((l) => !room.translations.find((t) => t.locale === l)?.name).map((l) => `nom ${l.toUpperCase()}`),
              !fr?.description && "description FR",
            ].filter(Boolean) as string[];
            const upcoming = room.bookings.length;
            return (
              <li key={room.id} className={room.active ? "rm-row" : "rm-row is-off"}>
                <Link href={`/admin/rooms/${room.id}`} className="rm-photo" aria-label={`Modifier ${name}`}>
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" width={320} height={220} loading="lazy" />
                  ) : (
                    <span className="rm-nophoto">
                      <ImageOff aria-hidden="true" /> Pas de photo
                    </span>
                  )}
                </Link>
                <div className="rm-main">
                  <div className="rm-title">
                    <h2>
                      <Link href={`/admin/rooms/${room.id}`}>{name}</Link>
                    </h2>
                    <span className={room.active ? "adm-pill adm-pill--ok" : "adm-pill rm-pill-off"}>{room.active ? "En ligne" : "Hors ligne"}</span>
                  </div>
                  <p className="rm-meta">
                    {room.maxAdults} pers. max{room.sizeM2 ? ` · ${room.sizeM2} m²` : ""} · {room.images.length} photo{room.images.length > 1 ? "s" : ""} · {upcoming} séjour{upcoming > 1 ? "s" : ""} à venir
                  </p>
                  {missing.length > 0 && <p className="rm-missing">À compléter : {missing.join(", ")}</p>}
                </div>
                <div className="rm-price">
                  <strong className="adm-num">{price(Number(room.basePrice), room.currency)}</strong>
                  <span>par nuit, 2 pers.</span>
                  {room.extraGuestPrice != null && <span className="adm-num">+ {price(Number(room.extraGuestPrice), room.currency)} / pers. en plus</span>}
                </div>
                <div className="rm-acts">
                  <Link href={`/admin/rooms/${room.id}`} className="adm-btn adm-btn--primary">
                    Modifier
                  </Link>
                  <form action={toggleRoom}>
                    <input type="hidden" name="id" value={room.id} />
                    <button type="submit" className="adm-btn">
                      {room.active ? "Mettre hors ligne" : "Mettre en ligne"}
                    </button>
                  </form>
                  {room.active && (
                    <a href={`/fr/rooms/${room.slug}`} target="_blank" rel="noreferrer" className="rm-link">
                      <ExternalLink aria-hidden="true" /> Voir sur le site
                    </a>
                  )}
                  {room._count.bookings === 0 && (
                    <form action={deleteRoom}>
                      <input type="hidden" name="id" value={room.id} />
                      <ConfirmSubmit message={`Supprimer définitivement « ${name} » ? Ses photos et textes seront perdus.`} confirm="Supprimer la chambre" className="rm-link rm-link--danger">
                        Supprimer
                      </ConfirmSubmit>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="adm-muted mt-4">Une chambre qui a déjà des réservations ne se supprime pas : mettez-la hors ligne. Les prix par nuit se changent dans le calendrier.</p>
    </>
  );
}
