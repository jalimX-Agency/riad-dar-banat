"use client";

import { useEffect, useRef, useState } from "react";

export type ClockStop = { id: string; time: string; title: string };

/**
 * The riad page's signature: the hours of the day, pinned under the header.
 * A gold line fills as the day goes by and the hour on screen is marked.
 * Links work without JS; the line and the mark need it.
 */
export function DayClock({
  stops,
  label,
}: {
  stops: ClockStop[];
  label: string;
}) {
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const els = stops
      .map((s) => document.getElementById(s.id))
      .filter((e): e is HTMLElement => Boolean(e));
    if (els.length === 0) return;
    // A moment is "now" when it crosses the upper third of the screen.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const i = els.indexOf(e.target as HTMLElement);
            if (i >= 0) setActive(i);
          }
        }
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [stops]);

  // On phones the hours scroll sideways: keep the current one in view.
  useEffect(() => {
    const list = listRef.current;
    const item = list?.children[active] as HTMLElement | undefined;
    if (!list || !item || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({
      left: item.offsetLeft - list.clientWidth / 2 + item.offsetWidth / 2,
      behavior: "smooth",
    });
  }, [active]);

  const progress = stops.length > 1 ? active / (stops.length - 1) : 0;

  return (
    <nav className="dd-clock" aria-label={label}>
      <div className="wrap">
        <div className="dd-clock-in">
          <span className="dd-clock-line" aria-hidden="true">
            <span style={{ transform: `scaleX(${progress})` }} />
          </span>
          <ol ref={listRef}>
            {stops.map((s, i) => (
              <li
                key={s.id}
                className={
                  i === active ? "is-now" : i < active ? "is-past" : undefined
                }
              >
                <a
                  href={`#${s.id}`}
                  aria-current={i === active ? "step" : undefined}
                  title={s.title}
                >
                  <time>{s.time}</time>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </nav>
  );
}
