"use client";

import { useState } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

/**
 * Room row photo: mini-carousel with gold arrows so visitors can browse
 * the room's photos straight from the rooms list. Clicking the photo
 * still opens the room page.
 */
export function RoomRowMedia({ slug, name, images }: { slug: string; name: string; images: string[] }) {
  const [index, setIndex] = useState(0);
  if (images.length === 0) return null;
  const step = (d: number) => setIndex((i) => (i + d + images.length) % images.length);
  return (
    <div className="db-roomrow-media">
      <Link href={`/rooms/${slug}`} className="db-roomrow-arch" aria-label={name}>
        <Image key={images[index]} src={images[index]} alt={`${name} — ${index + 1}`} fill sizes="(min-width: 900px) 26vw, 100vw" className="object-cover" />
        {images.length > 1 && (
          <span className="db-roomrow-badge">
            {index + 1} / {images.length}
          </span>
        )}
      </Link>
      {images.length > 1 && (
        <>
          <button type="button" className="db-roomrow-arrow is-prev" aria-label="‹" onClick={() => step(-1)}>
            ‹
          </button>
          <button type="button" className="db-roomrow-arrow is-next" aria-label="›" onClick={() => step(1)}>
            ›
          </button>
          <span className="db-roomrow-dots" aria-hidden="true">
            {images.map((src, i) => (
              <i key={src} className={i === index ? "is-active" : ""} />
            ))}
          </span>
        </>
      )}
    </div>
  );
}
