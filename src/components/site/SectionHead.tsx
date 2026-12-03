import { Reveal } from "./Reveal";

function RosetteMark() {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg viewBox="0 0 40 40" className="db-kicker-rosette" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4">
        {petals.map((deg) => (
          <ellipse key={deg} cx="20" cy="11" rx="4.4" ry="8" transform={`rotate(${deg} 20 20)`} />
        ))}
        <circle cx="20" cy="20" r="3" />
      </g>
    </svg>
  );
}

/** Section header system: rosette kicker, display title, lead. */
export function SectionHead({ kicker, title, lead }: { kicker: string; title: string; lead?: string }) {
  return (
    <Reveal>
      <p className="db-kicker">
        <RosetteMark />
        <span>{kicker}</span>
        <span className="db-kicker-line" aria-hidden="true" />
      </p>
      <h2 className="text-display-l">{title}</h2>
      {lead && <p className="mt-6 max-w-[60ch] text-lead text-ink-muted">{lead}</p>}
    </Reveal>
  );
}
