"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

type Props = {
  images: string[];
  name: string;
  closeLabel: string;
  seeAllLabel: string;
};

/** Room gallery: square-cornered mosaic, and a fullscreen viewer with counter and prev/next. */
export function RoomGallery({ images, name, closeLabel, seeAllLabel }: Props) {
  const [viewer, setViewer] = useState<number | null>(null);
  const step = useCallback(
    (d: number) => setViewer((v) => (v === null ? v : (v + d + images.length) % images.length)),
    [images.length],
  );
  const closeViewer = useCallback(() => setViewer(null), []);

  useEffect(() => {
    if (viewer === null) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [viewer, step, closeViewer]);

  if (images.length === 0) return null;

  return (
    <>
      {/* Desktop: one large photo and two beside it. Phone: every photo in a
          row that swipes natively (scroll snap), no arrows to aim at. */}
      <div className="drm-gallery">
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            className={`drm-gallery-item${i === 0 ? " is-main" : ""}${i > 2 ? " is-extra" : ""}`}
            onClick={() => setViewer(i)}
            aria-label={`${name} — ${i + 1} / ${images.length}`}
          >
            <Image
              src={src}
              alt={`${name} — ${i + 1}`}
              fill
              sizes={i === 0 ? "(min-width: 900px) 56vw, 88vw" : "(min-width: 900px) 20vw, 88vw"}
              priority={i === 0}
              className="object-cover"
            />
          </button>
        ))}
        {images.length > 1 && (
          <button type="button" className="drm-gallery-all" onClick={() => setViewer(0)}>
            {seeAllLabel}
          </button>
        )}
      </div>

      {viewer !== null &&
        createPortal(
          <div className="db-lightbox" role="dialog" aria-modal="true" aria-label={name}>
            <div className="db-lightbox-bar">
              <p className="db-room-viewer-count">
                {name} · {viewer + 1} / {images.length}
              </p>
              <button type="button" className="db-lightbox-close" aria-label={closeLabel} onClick={closeViewer}>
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
