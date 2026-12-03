"use client";

import { usePathname } from "@/i18n/navigation";

/** Page transition: each route fades and rises in, once. */
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="db-page-enter">
      {children}
    </div>
  );
}
