import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale, getMessages } from "next-intl/server";
import { Footer } from "@/components/site/Footer";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { Header } from "@/components/site/Header";
import { routing } from "@/i18n/routing";
import { fontClasses } from "../fonts";
import "../globals.css";

export const revalidate = 86400;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Riad Dar Banat", template: "%s | Riad Dar Banat" },
  manifest: "/site.webmanifest",
  icons: { icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-touch-icon.png" },
};

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  // Client components (booking bar and flow) need these namespaces; the rest stays on the server.
  const all = await getMessages();
  const messages = { nav: all.nav, book: all.book, rooms: all.rooms, room: all.room, amenities: all.amenities, contact: all.contact };
  return (
    <html lang={locale} className={fontClasses}>
      <body className="flex min-h-svh flex-col">
        <NextIntlClientProvider messages={messages}>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppFloat locale={locale} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
