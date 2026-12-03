function RosetteMark() {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg viewBox="0 0 40 40" className="db-marquee-rosette" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.6">
        {petals.map((deg) => (
          <ellipse key={deg} cx="20" cy="11" rx="4.4" ry="8" transform={`rotate(${deg} 20 20)`} />
        ))}
        <circle cx="20" cy="20" r="3" />
      </g>
    </svg>
  );
}

/** Slow gold marquee strip between hero and content. */
export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="db-marquee" data-theme="dark" aria-hidden="true">
      <div className="db-marquee-track">
        {[0, 1].map((half) => (
          <div key={half} className="db-marquee-half">
            {row.map((item, i) => (
              <span key={i} className="db-marquee-item">
                {item}
                <RosetteMark />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
