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
 * gold arrows and swipe on the main photo, "1 / N photos" badge, "+N" veil
 * on the last thumbnail opening the viewer at the first hidden photo, and a
 * fullscreen viewer with counter and prev/next. Tall photos show whole over
 * a blurred fill of themselves so the wide frame never cuts them.
 */
export function RoomGallery({ images, name, photosLabel, closeLabel }: Props) {
  const [viewer, setViewer] = useState<number | null>(null);
  const [current, setCurrent] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  // Natural width/height per photo, learned on load: tall photos (portrait,
  // square, near-square) render whole over a blurred fill of themselves so
  // they are never cut by the wide arch frame; wide photos keep filling it.
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const ratio = ratios[images[current]];
  const isTall = ratio !== undefined && ratio < 1.35;
  const slide = useCallback(
    (d: number) => setCurrent((c) => (c + d + images.length) % images.length),
    [images.length],
  );
  const step = useCallback(
    (d: number) => setViewer((v) => (v === null ? v : (v + d + images.length) % images.length)),
    [images.length],
  );
  // Closing the viewer leaves the main photo on the photo last viewed.
  const closeViewer = useCallback(() => {
    setViewer((v) => {
      if (v !== null) setCurrent(v);
      return null;
    });
  }, []);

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
  const side = images.slice(1, 4);

  return (
    <>
      <div className="db-room-gallery">
        <div
          className="db-room-gallery-mainwrap"
          onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX === null) return;
            const dx = e.changedTouches[0].clientX - touchX;
            if (dx < -40) slide(1);
            if (dx > 40) slide(-1);
            setTouchX(null);
          }}
        >
          <button type="button" className="db-room-gallery-main" onClick={() => setViewer(current)} aria-label={`${name} — ${current + 1}`}>
            {isTall && (
              <Image key={`bg-${images[current]}`} src={images[current]} alt="" aria-hidden="true" fill sizes="(min-width: 900px) 62vw, 100vw" className="db-room-gallery-bg" />
            )}
            <Image
              key={images[current]}
              src={images[current]}
              alt={`${name} — ${current + 1}`}
              fill
              sizes="(min-width: 900px) 62vw, 100vw"
              className={isTall ? "db-room-gallery-fg" : "object-cover"}
              priority
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalHeight > 0) {
                  const r = naturalWidth / naturalHeight;
                  setRatios((prev) => (prev[images[current]] === r ? prev : { ...prev, [images[current]]: r }));
                }
              }}
            />
            <span className="db-room-gallery-badge">
              {current + 1} / {images.length} {photosLabel}
            </span>
          </button>
          {images.length > 1 && (
            <>
              <button type="button" className="db-room-gallery-arrow is-prev" aria-label="‹" onClick={() => slide(-1)}>
                ‹
              </button>
              <button type="button" className="db-room-gallery-arrow is-next" aria-label="›" onClick={() => slide(1)}>
                ›
              </button>
            </>
          )}
        </div>
        {side.length > 0 && (
          <div className="db-room-gallery-side">
            {side.map((src, i) => (
              <button
                key={src}
                type="button"
                className={`db-room-gallery-thumb ${current === i + 1 ? "is-active" : ""}`}
                onClick={() => (i === side.length - 1 && images.length > 4 ? setViewer(4) : setCurrent(i + 1))}
                aria-label={`${name} — ${i + 2}`}
              >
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
