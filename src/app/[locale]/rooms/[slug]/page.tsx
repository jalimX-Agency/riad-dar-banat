import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { formatPrice, getRoom, getRooms } from "@/lib/rooms";

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  return (await getRooms(params.locale)).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const room = await getRoom(locale, slug);
  return room ? { title: room.name, description: room.tagline || undefined } : {};
}

// TODO: gallery, amenities, booking
export default async function RoomPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const room = await getRoom(locale, slug);
  if (!room) notFound();
  return (
    <article className="wrap py-24">
      <h1 className="text-display-l">{room.name}</h1>
      <p className="mt-6 max-w-[60ch] text-lead">{room.tagline}</p>
      <p className="mt-6 max-w-[68ch]">{room.description}</p>
      <p className="mt-6 font-semibold text-accent-text tabular-nums">{formatPrice(room.basePrice, room.currency, locale)}</p>
    </article>
  );
}
