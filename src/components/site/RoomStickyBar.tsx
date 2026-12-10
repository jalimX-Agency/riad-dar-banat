"use client";

import { useEffect, useState } from "react";

/**
 * Phone only: the price and a Book button stay at the bottom of the screen
 * until the booking widget itself is in view.
 */
export function RoomStickyBar({ price, perNight, label, target }: { price: string; perNight: string; label: string; target: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHidden(e.isIntersecting), { rootMargin: "0px 0px -20% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [target]);
  return (
    <div className={hidden ? "drm-sticky is-hidden" : "drm-sticky"} aria-hidden={hidden}>
      <p>
        <strong>{price}</strong> {perNight}
      </p>
      <a href={`#${target}`} className="db-btn db-btn--main" tabIndex={hidden ? -1 : 0}>
        {label}
      </a>
    </div>
  );
}
