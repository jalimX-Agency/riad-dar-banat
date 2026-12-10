"use client";

import { useEffect, useState } from "react";
import { usePathname } from "@/i18n/navigation";

// The first page a visitor opens shows at once (no fade): a fade there delays the
// largest image (LCP). Later page changes inside the site fade in. The flag is set
// after the first mount, never during render, so server and client HTML match.
let hydrated = false;

/** Page transition: each route fades in, once, except the landing page. */
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [animate] = useState(() => hydrated);
  useEffect(() => {
    hydrated = true;
  }, []);
  return (
    <div key={pathname} className={animate ? "db-page-enter" : undefined}>
      {children}
    </div>
  );
}
