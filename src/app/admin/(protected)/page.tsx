import Link from "next/link";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

const fmt = (d: Date) => d.toISOString().slice(0, 10);

export default async function AdminHome() {
  await requireUser();
  const [rooms, gallery, requested, confirmed, unreadMessages, recent] = await Promise.all([
    db.room.count(),
    db.galleryImage.count(),
    db.booking.count({ where: { status: "REQUESTED" } }),
    db.booking.count({ where: { status: "CONFIRMED" } }),
    db.message.count({ where: { readAt: null } }),
    db.booking.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { room: { include: { translations: true } } } }),
  ]);
  const cards = [
    { label: "Chambres", value: rooms, href: "/admin/rooms" },
    { label: "Photos galerie", value: gallery, href: "/admin/gallery" },
    { label: "Demandes en attente", value: requested, href: "/admin/bookings" },
    { label: "Réservations confirmées", value: confirmed, href: "/admin/bookings" },
    { label: "Messages non lus", value: unreadMessages, href: "/admin/messages" },
  ];
  return (
    <>
      <h1 className="text-display-m">Tableau de bord</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="border border-line p-6">
            <p className="text-4xl font-semibold tabular-nums">{c.value}</p>
            <p className="mt-2 text-ink-muted">{c.label}</p>
          </Link>
        ))}
      </div>
      <h2 className="mt-12 text-display-m">Dernières réservations</h2>
      {recent.length === 0 ? (
        <p className="mt-4 text-ink-muted">Aucune réservation pour le moment.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {recent.map((b) => (
            <li key={b.id} className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-3">
              <strong>{b.guestName}</strong>
              <span>{b.room.translations.find((t) => t.locale === "fr")?.name ?? b.room.slug}</span>
              <span>
                {fmt(b.checkIn)} → {fmt(b.checkOut)}
              </span>
              <span className="text-ink-muted">{b.status}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
