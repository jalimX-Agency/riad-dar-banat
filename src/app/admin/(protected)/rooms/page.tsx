import Link from "next/link";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { createRoom, deleteRoom } from "./actions";

export default async function AdminRooms() {
  await requireUser();
  const rooms = await db.room.findMany({ orderBy: { order: "asc" }, include: { translations: true, _count: { select: { bookings: true } } } });
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-display-m">Chambres</h1>
        <form action={createRoom} className="ml-auto">
          <button type="submit" className="db-btn db-btn--main">
            Nouvelle chambre
          </button>
        </form>
      </div>
      <div className="mt-8 grid gap-3">
        {rooms.map((room) => {
          const fr = room.translations.find((t) => t.locale === "fr");
          return (
            <div key={room.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-4">
              <span className="tabular-nums text-ink-muted">{room.order}</span>
              <strong>{fr?.name || room.slug}</strong>
              <span className="tabular-nums">
                {Number(room.basePrice)} {room.currency} / nuit
              </span>
              <span className="text-ink-muted">{room.active ? "En ligne" : "Hors ligne"}</span>
              <span className="text-ink-muted">{room._count.bookings} réservation(s)</span>
              <span className="ml-auto flex gap-3">
                <Link href={`/admin/rooms/${room.id}`} className="db-btn db-btn--line">
                  Modifier
                </Link>
                <form action={deleteRoom}>
                  <input type="hidden" name="id" value={room.id} />
                  <button type="submit" className="db-btn db-btn--text">
                    {room._count.bookings > 0 ? "Désactiver" : "Supprimer"}
                  </button>
                </form>
              </span>
            </div>
          );
        })}
        {rooms.length === 0 && <p className="text-ink-muted">Aucune chambre. Créez la première.</p>}
      </div>
    </>
  );
}
