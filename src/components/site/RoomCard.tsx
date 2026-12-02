import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { formatPrice, type RoomView } from "@/lib/rooms";

export function RoomCard({ room, locale }: { room: RoomView; locale: string }) {
  return (
    <Link href={`/rooms/${room.slug}`} className="db-room">
      {room.cover && <Image src={room.cover} alt="" width={828} height={787} sizes="(min-width: 768px) 33vw, 100vw" className="db-arch" />}
      <h3>{room.name}</h3>
      <p>{room.tagline}</p>
      <strong>{formatPrice(room.basePrice, room.currency, locale)}</strong>
    </Link>
  );
}
