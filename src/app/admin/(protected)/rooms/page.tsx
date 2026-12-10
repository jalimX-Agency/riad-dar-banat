import Link from "next/link";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { createRoom, deleteRoom } from "./actions";

export default async function AdminRooms() {
  await requireUser();
  const rooms = await db.room.findMany({ orderBy: { order: "asc" }, include: { translations: true, _count: { select: { bookings: true } } } });
  const month = new Date().toISOString().slice(0, 7);
  return (
    <>
      <div className="db-adm-top">
        <div>
          <p className="db-adm-date">{rooms.filter((r) => r.active).length} en ligne · {rooms.length} au total</p>
          <h1 className="db-adm-h1">Chambres</h1>
        </div>
        <form action={createRoom}>
          <button type="submit" className="db-adm-cta">+ Nouvelle chambre</button>
        </form>
      </div>
      {rooms.length === 0 && (
        <section className="db-adm-card"><p className="db-adm-mut">Aucune chambre. Créez la première.</p></section>
      )}
      <div className="db-adm-roomcards">
        {rooms.map((room) => {
          const fr = room.translations.find((t) => t.locale === "fr");
          const cover = mediaUrl(room.coverImage ?? room.images[0]);
          return (
            <article key={room.id} className="db-adm-roomcard">
              <div className="db-adm-roomphoto">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt={fr?.name || room.slug} width={640} height={400} loading="lazy" />
                ) : (
                  <span className="db-adm-roomnophoto">Pas de photo</span>
                )}
                <span className={`db-adm-pill ${room.active ? "db-adm-pill--conf" : "db-adm-pill--can"} db-adm-roomstatus`}>
                  {room.active ? "En ligne" : "Hors ligne"}
                </span>
              </div>
              <div className="db-adm-roombody">
                <div className="db-adm-roomhead">
                  <h2>{fr?.name || room.slug}</h2>
                  <span className="db-adm-roomprice">{Number(room.basePrice)} {room.currency}<small> / nuit</small></span>
                </div>
                <p className="db-adm-mut">
                  {room.maxAdults} voyageur(s){room.sizeM2 ? ` · ${room.sizeM2} m²` : ""} · {room.images.length} photo(s) · {room._count.bookings} réservation(s)
                </p>
                <div className="db-adm-actions">
                  <Link href={`/admin/rooms/${room.id}`} className="db-adm-act db-adm-act--mail">Modifier</Link>
                  <Link href={`/admin/calendar?m=${month}&room=${room.slug}`} className="db-adm-act db-adm-act--wa">Calendrier</Link>
                  <form action={deleteRoom}>
                    <input type="hidden" name="id" value={room.id} />
                    <button type="submit" className="db-adm-act db-adm-act--del">{room._count.bookings > 0 ? "Désactiver" : "Supprimer"}</button>
                  </form>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
