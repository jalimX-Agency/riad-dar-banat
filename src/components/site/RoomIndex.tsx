"use client";

import { useState } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

export type RoomIndexItem = { slug: string; name: string; meta: string; price: string; cover: string };

/**
 * Home rooms: one large photo and the list of every room. Pointing at (or
 * focusing) a room shows its photo; on phones each row carries its own.
 */
export function RoomIndex({ rooms }: { rooms: RoomIndexItem[] }) {
  const [active, setActive] = useState(0);
  const current = rooms[active] ?? rooms[0];
  if (!current) return null;
  return (
    <div className="dh-rooms">
      <Link href={`/rooms/${current.slug}`} className="dh-rooms-photo" tabIndex={-1} aria-hidden="true">
        {rooms.map((r, i) =>
          r.cover ? (
            <Image
              key={r.slug}
              src={r.cover}
              alt=""
              fill
              sizes="(min-width: 900px) 56vw, 100vw"
              className={i === active ? "is-on" : undefined}
              loading={i === 0 ? "eager" : "lazy"}
            />
          ) : null,
        )}
      </Link>
      <ul className="dh-rooms-list">
        {rooms.map((r, i) => (
          <li key={r.slug}>
            <Link
              href={`/rooms/${r.slug}`}
              className={i === active ? "dh-room-row is-on" : "dh-room-row"}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              {r.cover && (
                <span className="dh-room-thumb" aria-hidden="true">
                  <Image src={r.cover} alt="" fill sizes="96px" />
                </span>
              )}
              <span className="dh-room-name">{r.name}</span>
              <span className="dh-room-meta">{r.meta}</span>
              <span className="dh-room-price">{r.price}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
