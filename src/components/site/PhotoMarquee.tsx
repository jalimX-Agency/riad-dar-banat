import Image from "next/image";

type Item = { src: string; alt: string };

/** Infinite strip of arch-shaped photos drifting left; pauses on hover. */
export function PhotoMarquee({ items }: { items: Item[] }) {
  if (items.length === 0) return null;
  const half = [...items, ...items];
  return (
    <div className="db-photo-marquee" aria-hidden="true">
      <div className="db-photo-track">
        {[0, 1].map((h) => (
          <div key={h} className="db-photo-half">
            {half.map((item, i) => (
              <span key={i} className="db-photo-tile">
                <Image src={item.src} alt="" width={480} height={640} sizes="240px" className="db-photo-img" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
