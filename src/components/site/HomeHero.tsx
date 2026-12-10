"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/**
 * The door (design system signature 1): the photo starts inside the arch on
 * the courtyard green and opens to full bleed over the first scroll. The
 * title sits lower left and is never hidden. Reduced motion: opened, still.
 */
export function HomeHero({
  src,
  videoSrc,
  alt,
  title,
  lead,
  place,
}: {
  src: string;
  videoSrc?: string | null;
  alt: string;
  title: string;
  lead: string;
  place: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--open", "1");
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const open = Math.min(1, window.scrollY / (window.innerHeight * 0.55));
      el.style.setProperty("--open", open.toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={ref} className="dh-hero" data-theme="dark">
      <div className="dh-hero-door db-arch">
        <div className="dh-hero-frame">
          {src && <Image src={src} alt={alt} fill priority sizes="100vw" className="dh-hero-img" />}
          {videoSrc && <video className="dh-hero-img" src={videoSrc} poster={src} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />}
        </div>
      </div>
      <div className="dh-hero-shade" aria-hidden="true" />
      <div className="dh-hero-text wrap">
        <h1 className="dh-hero-title">{title}</h1>
        <p className="dh-hero-lead">{lead}</p>
        <p className="dh-hero-place">{place}</p>
      </div>
    </section>
  );
}
