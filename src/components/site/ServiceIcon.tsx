import {
  Bath,
  BellRing,
  CarFront,
  Clock,
  Coffee,
  Compass,
  Flower2,
  Luggage,
  Sparkles,
  SquareParking,
  Sun,
  UtensilsCrossed,
  Waves,
  Wifi,
  Wind,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  pool: Waves,
  jacuzzi: Bath,
  breakfast: Coffee,
  restaurant: UtensilsCrossed,
  reception: Clock,
  "room-service": BellRing,
  housekeeping: Sparkles,
  massage: Flower2,
  hammam: Flower2,
  shuttle: CarFront,
  excursions: Compass,
  parking: SquareParking,
  wifi: Wifi,
  luggage: Luggage,
  terrace: Sun,
  climate: Wind,
  sparkles: Sparkles,
};

export function ServiceIcon({ name }: { name: string }) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon size={26} strokeWidth={1.5} aria-hidden="true" />;
}
