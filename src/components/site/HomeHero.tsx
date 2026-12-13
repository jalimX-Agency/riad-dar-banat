"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/**
 * Hero 2030 — "Le Seuil" as a door of light: a gold seam draws itself down
 * the arch, the arch opens to full bleed, the headline rises word by word.
 * The arch holds the film when there is one. Layers: photo around the door, giant outlined
 * DAR BANAT, gold dust, cursor light. Reduced motion: still, opened.
 */

const DUST = [
  { left: "12%", top: "22%", size: 3, delay: "0s", dur: "9s" },
  { left: "22%", top: "64%", size: 2, delay: "1.4s", dur: "11s" },
  { left: "31%", top: "38%", size: 4, delay: "2.2s", dur: "10s" },
  { left: "44%", top: "16%", size: 2, delay: "0.8s", dur: "8s" },
  { left: "52%", top: "72%", size: 3, delay: "3s", dur: "12s" },
  { left: "61%", top: "28%", size: 2, delay: "1.9s", dur: "9s" },
  { left: "70%", top: "55%", size: 4, delay: "0.4s", dur: "10s" },
  { left: "78%", top: "18%", size: 2, delay: "2.6s", dur: "8s" },
  { left: "86%", top: "66%", size: 3, delay: "1.1s", dur: "11s" },
  { left: "17%", top: "82%", size: 2, delay: "3.4s", dur: "9s" },
  { left: "66%", top: "84%", size: 2, delay: "0.6s", dur: "10s" },
  { left: "38%", top: "58%", size: 2, delay: "2.9s", dur: "12s" },
];

function Rosette() {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg viewBox="0 0 40 40" className="db-hero-rosette" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.2">
        {petals.map((deg) => (
          <ellipse key={deg} cx="20" cy="11" rx="4.4" ry="8" transform={`rotate(${deg} 20 20)`} />
        ))}
        <circle cx="20" cy="20" r="3" />
      </g>
    </svg>
  );
}

export function HomeHero({
  src,
  videoSrc,
  alt,
  title,
  lead,
  kicker,
  scrollCue,
}: {
  src: string;
  videoSrc?: string | null;
  alt: string;
  title: string;
  lead: string;
  kicker: string;
  scrollCue: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const words = title.split(" ");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty("--sy", String(window.scrollY));
      });
    };
    const onPointer = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${((e.clientX - rect.left) / rect.width) * 100}%`);
      el.style.setProperty("--my", `${((e.clientY - rect.top) / rect.height) * 100}%`);
      el.style.setProperty("--px", String((e.clientX - rect.left) / rect.width - 0.5));
      el.style.setProperty("--py", String((e.clientY - rect.top) / rect.height - 0.5));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointermove", onPointer);
    return () => {
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointermove", onPointer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={ref} className="db-hero" data-theme="dark">
      <div className="db-hero-photo" aria-hidden="true">
        <Image src={src} alt="" fill priority sizes="100vw" className="db-hero-photo-img" />
      </div>
      <div className="db-hero-shade" aria-hidden="true" />

      <p className="db-hero-outline" aria-hidden="true">
        DAR&nbsp;BANAT
      </p>

      {/* The door opens onto the film: one video, inside the arch, which stays
          open full-bleed once the opening ends. Without a video, the photo. */}
      <div className={videoSrc ? "db-hero-arch db-hero-arch--video" : "db-hero-arch"} aria-hidden="true">
        {videoSrc ? (
          <video className="db-hero-arch-img db-hero-video" src={videoSrc} poster={src} autoPlay muted loop playsInline preload="auto" />
        ) : (
          <Image src={src} alt={alt} fill priority sizes="100vw" className="db-hero-arch-img" />
        )}
        <span className="db-hero-arch-shade" />
        <span className="db-hero-seam" />
      </div>

      <div className="db-hero-dust" aria-hidden="true">
        {DUST.map((d, i) => (
          <span
            key={i}
            style={{
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              animationDelay: d.delay,
              animationDuration: d.dur,
            }}
          />
        ))}
      </div>

      <div className="db-hero-glow" aria-hidden="true" />

      <div className="db-hero-text wrap">
        {/* one heading for search engines: the riad's name (kicker line) and the title, same look as before */}
        <h1 className="db-hero-h1">
        <span className="db-hero-kicker">
          <Rosette />
          <span>{kicker}</span>
        </span>{" "}
        <span className="db-hero-title">
          {words.map((word, i) => (
            <span key={i} className="db-hero-word">
              <span
                className={i === words.length - 1 ? "db-hero-word-inner db-hero-word-gold" : "db-hero-word-inner"}
                style={{ animationDelay: `${1.7 + i * 0.16}s` }}
              >
                {word}
              </span>
            </span>
          )).flatMap((w, i) => (i ? [" ", w] : [w]))}
        </span>
        </h1>
        <p className="db-hero-lead">{lead}</p>
      </div>

      <div className="db-hero-meta wrap" aria-hidden="true">
        <span className="db-hero-scroll">
          {scrollCue}
          <span className="db-hero-scroll-line" />
        </span>
        <span>Médina · Marrakech</span>
      </div>
    </section>
  );
}
