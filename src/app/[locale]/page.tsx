import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookingBar } from "@/components/site/BookingBar";
import { HomeHero } from "@/components/site/HomeHero";
import { JsonLd } from "@/components/site/JsonLd";
import { RoomCard } from "@/components/site/RoomCard";
import { Link } from "@/i18n/navigation";
import { getGallery } from "@/lib/gallery";
import { mediaUrl } from "@/lib/media";
import { getRooms } from "@/lib/rooms";
import { pageMetadata } from "@/lib/seo";

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return pageMetadata({ locale, path: "", title: t("seoTitle"), description: t("description") });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, rooms, gallery] = await Promise.all([getTranslations("home"), getRooms(locale), getGallery(locale)]);
  const preview = rooms.slice(0, 3);
  const riadPhoto = gallery.find((g) => g.category === "house") ?? gallery[0];
  const prices = rooms.map((r) => r.basePrice);
  const lodging = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: "Dar Banat",
    description: t("description"),
    url: `${base}/${locale}`,
    image: `${base}${mediaUrl("gallery/house-01.webp")}`,
    address: { "@type": "PostalAddress", addressLocality: "Marrakech", addressCountry: "MA" },
    numberOfRooms: rooms.length,
    ...(prices.length ? { priceRange: `${Math.min(...prices)}–${Math.max(...prices)} ${rooms[0].currency}` } : {}),
    makesOffer: rooms.map((r) => ({
      "@type": "Offer",
      name: r.name,
      url: `${base}/${locale}/rooms/${r.slug}`,
      price: r.basePrice,
      priceCurrency: r.currency,
      availability: "https://schema.org/InStock",
    })),
  };

  return (
    <>
      <JsonLd data={lodging} />
      <HomeHero
        src={mediaUrl("gallery/courtyard-01.webp")}
        alt={t("heroAlt")}
        title={t("title")}
        lead={t("lead")}
        kicker={t("kicker")}
        scrollCue={t("scrollCue")}
      />

      <div className="wrap relative z-10 -mt-10">
        <BookingBar />
      </div>

      <section className="wrap py-24">
        <h2 className="text-display-l">{t("roomsTitle")}</h2>
        <p className="mt-6 max-w-[60ch] text-lead text-ink-muted">{t("roomsLead")}</p>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {preview.map((room) => (
            <RoomCard key={room.id} room={room} locale={locale} />
          ))}
        </div>
        <p className="mt-10">
          <Link href="/rooms" className="db-btn db-btn--line">
            {t("seeAllRooms")}
          </Link>
        </p>
      </section>

      <section data-theme="dark" className="py-24">
        <div className="wrap grid items-center gap-12 md:grid-cols-2">
          <div>
            <h2 className="text-display-l">{t("riadTitle")}</h2>
            <p className="mt-6 max-w-[52ch] text-lead">{t("riadLead")}</p>
            <p className="mt-8">
              <Link href="/riad" className="db-btn db-btn--main">
                {t("riadLink")}
              </Link>
            </p>
          </div>
          {riadPhoto?.src && (
            <Image src={riadPhoto.src} alt={riadPhoto.alt} width={828} height={787} sizes="(min-width: 768px) 50vw, 100vw" className="db-arch" />
          )}
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="wrap py-24">
          <h2 className="text-display-l">{t("galleryTitle")}</h2>
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {gallery.slice(0, 4).map((g) =>
              g.src ? (
                <Image key={g.id} src={g.src} alt={g.alt} width={620} height={620} sizes="(min-width: 768px) 25vw, 50vw" className="aspect-square w-full object-cover" />
              ) : null,
            )}
          </div>
        </section>
      )}
    </>
  );
}
