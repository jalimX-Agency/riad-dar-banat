"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export type JourneyItem = { src: string; title: string; desc: string };

/**
 * Sticky horizontal photo journey: the section pins while vertical scroll
 * slides large landscape cards sideways, with a numbered caption and a
 * progress bar. Falls back to a plain horizontal scroll row when JS is off.
 */
export function PhotoJourney({ items, label }: { items: JourneyItem[]; label: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    let raf = 0;
    const update = () => {
      const rect = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      const done = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
      const p = total > 0 ? done / total : 0;
      const maxShift = Math.max(track.scrollWidth - window.innerWidth, 0);
      track.style.transform = `translate3d(${-p * maxShift}px, 0, 0)`;
      setProgress(p);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  if (items.length === 0) return null;
  const current = Math.min(items.length, Math.max(1, Math.round(progress * (items.length - 1)) + 1));
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section ref={sectionRef} className="db-journey" aria-label={label}>
      <div className="db-journey-sticky">
        <div ref={trackRef} className="db-journey-track">
          {items.map((item, i) => (
            <figure key={i} className="db-journey-card">
              <div className="db-journey-imgwrap">
                <Image
                  src={item.src}
                  alt={item.title}
                  width={1920}
                  height={1280}
                  sizes="(max-width: 768px) 85vw, 60vw"
                  className="db-journey-img"
                />
              </div>
              <figcaption className="db-journey-caption">
                <span className="db-journey-num" dir="ltr">
                  {pad(i + 1)} / {pad(items.length)}
                </span>
                <span className="db-journey-title">{item.title}</span>
                <span className="db-journey-desc">{item.desc}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="db-journey-progress" aria-hidden="true">
          <span className="db-journey-count" dir="ltr">
            {pad(current)} / {pad(items.length)}
          </span>
          <span className="db-journey-bar">
            <span className="db-journey-fill" style={{ transform: `scaleX(${progress})` }} />
          </span>
        </div>
      </div>
    </section>
  );
}
