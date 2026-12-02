import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RoomCard } from "@/components/site/RoomCard";
import { getRooms } from "@/lib/rooms";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "rooms" }))("title") };
}

// TODO: one large card and two small, never equal cards
export default async function RoomsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, rooms] = await Promise.all([getTranslations("rooms"), getRooms(locale)]);
  return (
    <section className="wrap py-24">
      <h1 className="text-display-l">{t("title")}</h1>
      {rooms.length === 0 && <p className="mt-6 text-ink-muted">{t("empty")}</p>}
      <div className="mt-12 grid gap-8 md:grid-cols-3">
        {rooms.map((room) => (
          <RoomCard key={room.id} room={room} locale={locale} />
        ))}
      </div>
    </section>
  );
}
