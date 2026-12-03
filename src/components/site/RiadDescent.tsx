"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

export type DescentStage = { src: string; alt: string; label: string; title: string; text: string };

/**
 * Motion signature 2: the descent. One pinned section, terrace to courtyard,
 * each photo sliding under the previous one. On phones and under
 * prefers-reduced-motion the stages stack as plain sections.
 */
export function RiadDescent({ stages }: { stages: DescentStage[] }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)").matches) return;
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
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={ref} className="db-descent" aria-label={stages.map((s) => s.label).join(", ")}>
      <div className="db-descent-sticky">
        {stages.map((s, i) => (
          <figure key={s.label} className="db-descent-panel" style={{ zIndex: i + 1 }} data-stage={i}>
            <div className="db-descent-photo">
              <Image src={s.src} alt={s.alt} fill sizes="100vw" className="object-cover" priority={i === 0} />
            </div>
            <figcaption className="db-descent-caption">
              <p className="text-eyebrow text-rose">{s.label}</p>
              <h2 className="mt-2 text-display-m">{s.title}</h2>
              <p className="mt-3 max-w-md text-ink/75">{s.text}</p>
            </figcaption>
          </figure>
        ))}
        <div className="db-descent-dots" aria-hidden="true">
          {stages.map((s, i) => (
            <span key={s.label} data-dot={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
