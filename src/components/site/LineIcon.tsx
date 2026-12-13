const paths: Record<string, React.ReactNode> = {
  shield: (<><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" /><path d="M9 12l2 2 4-4" /></>),
  transfer: (<><path d="M4 17V7a2 2 0 012-2h9a2 2 0 012 2v10" /><path d="M4 17h13M17 12h3l1 3v2h-4" /><circle cx="7.5" cy="17.5" r="1.8" /><circle cx="16.5" cy="17.5" r="1.8" /></>),
  mountain: (<><path d="M3 19l6-10 4 6 3-4 5 8z" /><circle cx="17.5" cy="6.5" r="2" /></>),
  camera: (<><rect x="3" y="7" width="18" height="13" rx="2" /><circle cx="12" cy="13.5" r="3.5" /><path d="M8 7l1.5-2.5h5L16 7" /></>),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  guests: (<><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S13.9 16 14.5 19" /><circle cx="17" cy="9" r="2.6" /><path d="M16 14.7c2.3.2 4 1.6 4.5 4.3" /></>),
};

export function LineIcon({ name, size = 26 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#b07d1e" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths[name] ?? paths.clock}
    </svg>
  );
}
