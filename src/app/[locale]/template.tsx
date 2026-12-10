"use client";

import { usePathname } from "@/i18n/navigation";

// The first page a visitor opens shows at once (no fade): a fade there delays the
// largest image (LCP). Later page changes inside the site fade in.
let firstPage = true;

/** Page transition: each route fades in, once, except the landing page. */
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // the server always renders the landing state, so the first client render matches it
  const onClient = typeof window !== "undefined";
  const animate = onClient && !firstPage;
  if (onClient) firstPage = false;
  return (
    <div key={pathname} className={animate ? "db-page-enter" : undefined}>
      {children}
    </div>
  );
}
