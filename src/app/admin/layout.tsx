import type { Metadata } from "next";
import { fontClasses } from "../fonts";
import "../globals.css";
import "./admin.css";

export const metadata: Metadata = { title: "Admin | Dar Banat", robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={fontClasses}>
      <body>{children}</body>
    </html>
  );
}
