import { Globe, Phone, DoorOpen, CircleDashed } from "lucide-react";
import { CHANNEL_MARKS } from "@/lib/admin/channel-marks";
import { sourceLabel } from "@/lib/admin/booking-sources";
import { cn } from "@/lib/cn";

const LUCIDE = { direct: Globe, phone: Phone, walkin: DoorOpen, other: CircleDashed } as const;

/**
 * The channel a booking came from, as its logo. Platform marks keep their brand colour;
 * the house channels (site, phone, walk-in, other) use a plain line icon.
 * Decorative when `label` is shown next to it, otherwise it carries the channel name.
 */
export function ChannelLogo({ source, size = 16, withLabel = false, className }: { source: string; size?: number; withLabel?: boolean; className?: string }) {
  const mark = CHANNEL_MARKS[source];
  const Icon = LUCIDE[source as keyof typeof LUCIDE] ?? CircleDashed;
  const name = sourceLabel(source);
  const glyph = mark ? (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={mark.hex} aria-hidden={withLabel || undefined} role={withLabel ? undefined : "img"} aria-label={withLabel ? undefined : name}>
      <path d={mark.path} />
    </svg>
  ) : (
    <Icon size={size} strokeWidth={1.5} aria-hidden={withLabel || undefined} aria-label={withLabel ? undefined : name} role={withLabel ? undefined : "img"} />
  );
  return (
    <span className={cn("adm-channel", className)} title={withLabel ? undefined : name}>
      {glyph}
      {withLabel && <span>{name}</span>}
    </span>
  );
}
