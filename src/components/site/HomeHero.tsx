"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/**
 * Motion signature 1 (design system): the hero photo starts inside the arch
 * and opens to full bleed on scroll. Pinned under 150vh; on phones and under
 * prefers-reduced-motion it is a plain arch section.
 */
export function HomeHero({ src, alt, title, lead }: { src: string; alt: string; title: string; lead: string }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const motionOk = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    if (!motionOk.matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
      el.style.setProperty("--open", p.toFixed(3));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={ref} className="db-hero" data-theme="dark">
      <div className="db-hero-sticky">
        <div className="db-hero-frame">
          <Image src={src} alt={alt} fill priority sizes="100vw" className="db-hero-img" />
          <div className="db-hero-shade" aria-hidden />
        </div>
        <div className="db-hero-text wrap">
          <h1 className="text-display-xl">{title}</h1>
          <p className="mt-6 max-w-[40ch] text-lead">{lead}</p>
        </div>
      </div>
    </section>
  );
}
