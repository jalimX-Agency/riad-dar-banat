"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

export type SpacePhoto = { src: string; alt: string };
export type Space = { id: string; label: string; cover: string; photos: SpacePhoto[] };

type Labels = { seeAll: string; all: string; photos: string; close: string; back: string };

/**
 * "En images": one arch card per space of the house. Clicking a card opens
 * that space's own gallery; the button below opens the full gallery.
 * Overlay: category tabs, masonry grid, then a full viewer with prev/next.
 */
export function GallerySpaces({ spaces, labels }: { spaces: Space[]; labels: Labels }) {
  const [cat, setCat] = useState<string | null>(null); // null = closed, "all" or space id
  const [viewer, setViewer] = useState<number | null>(null);

  const visible = useMemo<SpacePhoto[]>(() => {
    if (!cat) return [];
    if (cat === "all") return spaces.flatMap((s) => s.photos);
    return spaces.find((s) => s.id === cat)?.photos ?? [];
  }, [cat, spaces]);

  const close = useCallback(() => {
    setCat(null);
    setViewer(null);
  }, []);

  const step = useCallback(
    (d: number) => {
      setViewer((v) => (v === null || visible.length === 0 ? v : (v + d + visible.length) % visible.length));
    },
    [visible.length],
  );

  useEffect(() => {
    if (!cat) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") (viewer !== null ? setViewer(null) : close());
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [cat, viewer, close, step]);

  const tabs = [{ id: "all", label: labels.all }, ...spaces.map((s) => ({ id: s.id, label: s.label }))];

  return (
    <>
      <div className="db-spaces">
        {spaces.slice(0, 5).map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`db-space-card ${i === 0 ? "is-wide" : ""}`}
            onClick={() => setCat(s.id)}
          >
            <span className="db-space-arch">
              <Image src={s.cover} alt={s.label} fill sizes="(min-width: 900px) 22vw, 46vw" className="object-cover" />
              <span className="db-space-shade" aria-hidden="true" />
              <span className="db-space-count">
                {s.photos.length} {labels.photos}
              </span>
            </span>
            <span className="db-space-name">{s.label}</span>
          </button>
        ))}
      </div>

      <div className="db-spaces-more">
        <Link href="/gallery" className="db-btn db-btn--outline">
          {labels.seeAll}
        </Link>
      </div>

      {cat &&
        createPortal(
          <div className="db-lightbox" role="dialog" aria-modal="true" aria-label={labels.seeAll}>
          <div className="db-lightbox-bar">
            <div className="db-lightbox-tabs" role="tablist">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={cat === tab.id}
                  className={`db-lightbox-tab ${cat === tab.id ? "is-active" : ""}`}
                  onClick={() => {
                    setCat(tab.id);
                    setViewer(null);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button type="button" className="db-lightbox-close" aria-label={labels.close} onClick={close}>
              <span className="db-lightbox-close-x" aria-hidden="true">
                <i />
                <i />
              </span>
              {labels.close}
            </button>
          </div>

          {viewer === null ? (
            <div className="db-lightbox-grid">
              {visible.map((p, i) => (
                <button key={`${p.src}-${i}`} type="button" className="db-lightbox-item" onClick={() => setViewer(i)}>
                  <Image src={p.src} alt={p.alt} width={720} height={540} sizes="(min-width: 900px) 30vw, 46vw" className="db-lightbox-img" />
                </button>
              ))}
            </div>
          ) : (
            <div className="db-viewer">
              <button type="button" className="db-viewer-back" onClick={() => setViewer(null)}>
                ← {labels.back}
              </button>
              <button type="button" className="db-viewer-nav is-prev" aria-label="‹" onClick={() => step(-1)}>
                ‹
              </button>
              <figure className="db-viewer-fig">
                <Image
                  src={visible[viewer].src}
                  alt={visible[viewer].alt}
                  width={1600}
                  height={1100}
                  sizes="92vw"
                  className="db-viewer-img"
                  priority
                />
                <figcaption className="db-viewer-cap">
                  {visible[viewer].alt} · {viewer + 1} / {visible.length}
                </figcaption>
              </figure>
              <button type="button" className="db-viewer-nav is-next" aria-label="›" onClick={() => step(1)}>
                ›
              </button>
            </div>
          )}
          </div>,
          document.body,
        )}
    </>
  );
}
