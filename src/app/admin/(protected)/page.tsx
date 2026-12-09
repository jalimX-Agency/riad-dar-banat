import Link from "next/link";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

const fmt = (d: Date) => d.toISOString().slice(0, 10);
const STATUS_FR: Record<string, { label: string; cls: string }> = {
  REQUESTED: { label: "DEMANDE", cls: "db-adm-pill--req" },
  CONFIRMED: { label: "CONFIRMÉE", cls: "db-adm-pill--conf" },
  CANCELLED: { label: "ANNULÉE", cls: "db-adm-pill--can" },
};

export default async function AdminHome() {
  await requireUser();
  const [rooms, gallery, requested, confirmed, unreadMessages, recent, recentMessages] = await Promise.all([
    db.room.count(),
    db.galleryImage.count(),
    db.booking.count({ where: { status: "REQUESTED" } }),
    db.booking.count({ where: { status: "CONFIRMED" } }),
    db.message.count({ where: { readAt: null } }),
    db.booking.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { room: { include: { translations: true } } } }),
    db.message.findMany({ orderBy: { createdAt: "desc" }, take: 4 }),
  ]);
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Casablanca" });
  const kpis = [
    { n: requested, label: "Demandes en attente", sub: "à confirmer sous 24 h", href: "/admin/bookings" },
    { n: unreadMessages, label: "Messages non lus", sub: "depuis le formulaire contact", href: "/admin/messages" },
    { n: confirmed, label: "Réservations confirmées", sub: "dates bloquées pour les visiteurs", href: "/admin/calendar" },
    { n: rooms, label: "Chambres", sub: `${gallery} photos en galerie`, href: "/admin/rooms" },
  ];
  return (
    <>
      <div className="db-adm-top">
        <div>
          <p className="db-adm-date">{today}</p>
          <h1 className="db-adm-h1">Bonsoir, Riad Dar Banat</h1>
        </div>
        <Link href="/admin/calendar" className="db-adm-cta">Voir le calendrier</Link>
      </div>
      <div className="db-adm-kpis">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="db-adm-kpi">
            <span className="db-adm-kpi-n">{k.n}</span>
            <span className="db-adm-kpi-l">{k.label}</span>
            <span className="db-adm-kpi-s">{k.sub}</span>
          </Link>
        ))}
      </div>
      <div className="db-adm-grid">
        <section className="db-adm-card">
          <h2>Dernières réservations</h2>
          {recent.length === 0 ? (
            <p className="db-adm-mut">Aucune réservation pour le moment.</p>
          ) : (
            recent.map((b) => (
              <div key={b.id} className="db-adm-row">
                <span>
                  <strong>{b.guestName}</strong>{" "}
                  <span className="db-adm-mut">
                    · {b.room.translations.find((t) => t.locale === "fr")?.name ?? b.room.slug} · {fmt(b.checkIn)} → {fmt(b.checkOut)} · {Number(b.totalPrice)} {b.currency}
                  </span>
                </span>
                <span className={`db-adm-pill ${STATUS_FR[b.status]?.cls ?? ""}`}>{STATUS_FR[b.status]?.label ?? b.status}</span>
              </div>
            ))
          )}
        </section>
        <section className="db-adm-card">
          <h2>Messages récents</h2>
          {recentMessages.length === 0 ? (
            <p className="db-adm-mut">Aucun message pour le moment.</p>
          ) : (
            recentMessages.map((m) => (
              <div key={m.id} className="db-adm-arr">
                <span className="db-adm-av">{m.name.slice(0, 1).toUpperCase()}</span>
                <span>
                  <strong>{m.name}</strong>
                  <br />
                  <span className="db-adm-mut">{m.body.slice(0, 70)}{m.body.length > 70 ? "…" : ""}</span>
                </span>
                {!m.readAt && <span className="db-adm-pill db-adm-pill--new">NOUVEAU</span>}
              </div>
            ))
          )}
        </section>
      </div>
    </>
  );
}
