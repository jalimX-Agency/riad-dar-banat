"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

type Props = {
  src: string;
  alt: string;
  title: string;
  lead: string;
  kicker: string;
  scrollCue: string;
};

function RosetteMark() {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4">
        {petals.map((deg) => (
          <ellipse key={deg} cx="20" cy="11" rx="4.4" ry="8" transform={`rotate(${deg} 20 20)`} />
        ))}
        <circle cx="20" cy="20" r="3" />
      </g>
    </svg>
  );
}

/**
 * Motion signature 1 — the door. The hero photo starts inside the arch and
 * opens to full bleed as you scroll (pinned, under 150vh). On phones and
 * under reduced motion it becomes a plain section. The heading is never
 * hidden behind a reveal.
 */
export function HomeHero({ src, alt, title, lead, kicker, scrollCue }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      el.style.setProperty("--p", p.toFixed(4));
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

  const words = title.split(" ");
  const last = words.pop();

  return (
    <section ref={ref} className="db-door" data-theme="dark">
      <div className="db-door-sticky">
        <div className="db-door-photo">
          <Image src={src} alt={alt} fill priority sizes="100vw" />
        </div>
        <div className="db-door-shade" aria-hidden="true" />
        <div className="db-door-outline" aria-hidden="true" />
        <div className="db-door-text">
          <div className="wrap">
            <p className="db-door-kicker">
              <RosetteMark />
              <span>{kicker}</span>
            </p>
            <h1 className="db-door-title">
              {words.join(" ")} <span className="gold">{last}</span>
            </h1>
            <p className="db-door-lead">{lead}</p>
          </div>
        </div>
        <p className="db-door-cue" aria-hidden="true">
          <span>{scrollCue}</span>
          <span className="db-door-cue-line" />
        </p>
      </div>
    </section>
  );
}
