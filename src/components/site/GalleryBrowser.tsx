"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

export type GalleryGroup = { id: string; label: string; photos: { src: string; alt: string }[] };

type Labels = { all: string; close: string; back: string };

/**
 * Full gallery page browser: category tabs, photo grid, and a fullscreen
 * viewer (portal, Fermer pill + Retour, arrows, keyboard).
 */
export function GalleryBrowser({ groups, labels }: { groups: GalleryGroup[]; labels: Labels }) {
  const [cat, setCat] = useState("all");
  const [viewer, setViewer] = useState<number | null>(null);

  const visible = useMemo(() => {
    if (cat === "all") return groups.flatMap((g) => g.photos);
    return groups.find((g) => g.id === cat)?.photos ?? [];
  }, [cat, groups]);

  const step = useCallback(
    (d: number) => {
      setViewer((v) => (v === null || visible.length === 0 ? v : (v + d + visible.length) % visible.length));
    },
    [visible.length],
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

  const tabs = [{ id: "all", label: labels.all }, ...groups.map((g) => ({ id: g.id, label: g.label }))];

  return (
    <>
      <div className="db-gallery-tabs" role="tablist">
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

      <div className="db-gallery-grid">
        {visible.map((p, i) => (
          <button key={`${p.src}-${i}`} type="button" className="db-lightbox-item" onClick={() => setViewer(i)}>
            <Image src={p.src} alt={p.alt} width={720} height={540} sizes="(min-width: 900px) 30vw, 46vw" className="db-lightbox-img" />
          </button>
        ))}
      </div>

      {viewer !== null &&
        visible[viewer] &&
        createPortal(
          <div className="db-lightbox" role="dialog" aria-modal="true" aria-label={visible[viewer].alt}>
            <div className="db-lightbox-bar">
              <span className="db-viewer-count">
                {viewer + 1} / {visible.length}
              </span>
              <button type="button" className="db-lightbox-close" aria-label={labels.close} onClick={() => setViewer(null)}>
                <span className="db-lightbox-close-x" aria-hidden="true">
                  <i />
                  <i />
                </span>
                {labels.close}
              </button>
            </div>
            <div className="db-viewer">
              <button type="button" className="db-viewer-back" onClick={() => setViewer(null)}>
                ← {labels.back}
              </button>
              <button type="button" className="db-viewer-nav is-prev" aria-label="‹" onClick={() => step(-1)}>
                ‹
              </button>
              <figure className="db-viewer-fig">
                <Image src={visible[viewer].src} alt={visible[viewer].alt} width={1600} height={1100} sizes="92vw" className="db-viewer-img" priority />
                <figcaption className="db-viewer-cap">
                  {visible[viewer].alt} · {viewer + 1} / {visible.length}
                </figcaption>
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
