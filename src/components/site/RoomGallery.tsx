"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

type Props = {
  images: string[];
  name: string;
  photosLabel: string;
  closeLabel: string;
};

/**
 * Room gallery: asymmetric mosaic (large arched photo + stacked column),
 * "N photos" badge, fullscreen viewer with counter and prev/next.
 */
export function RoomGallery({ images, name, photosLabel, closeLabel }: Props) {
  const [viewer, setViewer] = useState<number | null>(null);
  const step = useCallback(
    (d: number) => setViewer((v) => (v === null ? v : (v + d + images.length) % images.length)),
    [images.length],
  );

  useEffect(() => {
    if (viewer === null) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewer(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [viewer, step]);

  if (images.length === 0) return null;
  const side = images.slice(1, 4);

  return (
    <>
      <div className="db-room-gallery">
        <button type="button" className="db-room-gallery-main" onClick={() => setViewer(0)} aria-label={`${name} — 1`}>
          <Image src={images[0]} alt={`${name} — 1`} fill sizes="(min-width: 900px) 62vw, 100vw" className="object-cover" priority />
          <span className="db-room-gallery-badge">
            {images.length} {photosLabel}
          </span>
        </button>
        {side.length > 0 && (
          <div className="db-room-gallery-side">
            {side.map((src, i) => (
              <button key={src} type="button" className="db-room-gallery-thumb" onClick={() => setViewer(i + 1)} aria-label={`${name} — ${i + 2}`}>
                <Image src={src} alt={`${name} — ${i + 2}`} fill sizes="(min-width: 900px) 24vw, 33vw" className="object-cover" />
                {i === side.length - 1 && images.length > 4 && (
                  <span className="db-room-gallery-more" aria-hidden="true">
                    +{images.length - 4}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {viewer !== null &&
        createPortal(
          <div className="db-lightbox" role="dialog" aria-modal="true" aria-label={name}>
            <div className="db-lightbox-bar">
              <p className="db-room-viewer-count">
                {name} · {viewer + 1} / {images.length}
              </p>
              <button type="button" className="db-lightbox-close" aria-label={closeLabel} onClick={() => setViewer(null)}>
                <span className="db-lightbox-close-x" aria-hidden="true">
                  <i />
                  <i />
                </span>
                {closeLabel}
              </button>
            </div>
            <div className="db-viewer">
              <button type="button" className="db-viewer-nav is-prev" aria-label="‹" onClick={() => step(-1)}>
                ‹
              </button>
              <figure className="db-viewer-fig">
                <Image src={images[viewer]} alt={`${name} — ${viewer + 1}`} width={1600} height={1100} sizes="92vw" className="db-viewer-img" priority />
              </figure>
              <button type="button" className="db-viewer-nav is-next" aria-label="›" onClick={() => step(1)}>
                ›
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
