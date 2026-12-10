import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BookingBar } from "@/components/site/BookingBar";
import { HomeHero } from "@/components/site/HomeHero";
import { JsonLd } from "@/components/site/JsonLd";
import { GallerySpaces, type Space } from "@/components/site/GallerySpaces";
import { PhotoJourney } from "@/components/site/PhotoJourney";
import { Reveal } from "@/components/site/Reveal";
import { RoomCard } from "@/components/site/RoomCard";
import { SectionHead } from "@/components/site/SectionHead";
import { Link } from "@/i18n/navigation";
import { getGallery } from "@/lib/gallery";
import { mediaUrl } from "@/lib/media";
import { localePath, routing } from "@/i18n/routing";
import { getRooms } from "@/lib/rooms";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { ServiceIcon } from "@/components/site/ServiceIcon";

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const meta = pageMetadata({ locale, path: "", title: t("seoTitle"), description: t("description") });
  // The home title already leads with the brand; keep the layout template from appending it again.
  return { ...meta, title: { absolute: t("seoTitle") } };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, rooms, gallery, settings] = await Promise.all([
    getTranslations("home"),
    getRooms(locale),
    getGallery(locale),
    getSettings(),
  ]);
  const preview = rooms.slice(0, 3);
  const usedPhotos = new Set<string>();
  const byCategory = (cats: string[]) => {
    const found = cats.map((c) => gallery.find((g) => g.category === c && g.src && !usedPhotos.has(g.src))).find(Boolean);
    if (found) usedPhotos.add(found.src);
    return found;
  };
  const riadPhoto = byCategory(["patio", "house"]) ?? gallery[0];
  const photoItems = gallery.filter((g) => g.src).map((g) => ({ src: g.src as string, alt: g.alt }));

  // "En images": one arch card per space, each opening its own gallery.
  // No people photos here (owner request): vie-du-riad and the two
  // people shots stay out of this section.
  const PEOPLE_KEYS = ["gallery/patio-05.webp", "gallery/petit-dejeuner-03.webp"];
  const SPACE_DEFS: { id: string; labelKey: string; cover: string }[] = [
    { id: "terrasse", labelKey: "galleryCatTerrasse", cover: "gallery/terrasse-02.webp" },
    { id: "hammam", labelKey: "galleryCatHammam", cover: "gallery/hammam-01.webp" },
    { id: "salons", labelKey: "galleryCatSalons", cover: "gallery/salons-01.webp" },
    { id: "cuisine", labelKey: "galleryCatCuisine", cover: "gallery/cuisine-02.webp" },
    { id: "details", labelKey: "galleryCatDetails", cover: "gallery/details-02.webp" },
    { id: "patio", labelKey: "galleryCatPatio", cover: "gallery/patio-01.webp" },
    { id: "petit-dejeuner", labelKey: "galleryCatPetitDejeuner", cover: "gallery/petit-dejeuner-02.webp" },
    { id: "entree", labelKey: "galleryCatEntree", cover: "gallery/entree-01.webp" },
  ];
  const spaces: Space[] = SPACE_DEFS.flatMap((def) => {
    const photos = gallery
      .filter((g) => g.category === def.id && g.src && !PEOPLE_KEYS.some((k) => g.src.endsWith(k)))
      .map((g) => ({ src: g.src as string, alt: g.alt }));
    if (photos.length === 0) return [];
    const cover = photos.find((p) => p.src.endsWith(def.cover))?.src ?? photos[0].src;
    return [{ id: def.id, label: t(def.labelKey), cover, photos }];
  });
  const journeyItems = gallery
    .filter((g) => g.category === "strip" && g.src)
    .map((g) => {
      const [title, ...rest] = g.alt.split("|");
      return { src: g.src as string, title: title.trim(), desc: rest.join("|").trim() };
    });
  const byKey = (suffix: string) => {
    const found = gallery.find((g) => g.src.endsWith(suffix) && !usedPhotos.has(g.src));
    if (found) usedPhotos.add(found.src);
    return found;
  };
  const momentPhotos = [
    byKey("gallery/petit-dejeuner-02.webp")?.src ?? byCategory(["petit-dejeuner", "terrasse"])?.src,
    byKey("gallery/patio-04.webp")?.src ?? byCategory(["terrasse", "patio"])?.src,
    byKey("gallery/medina-jemaa.webp")?.src ?? byCategory(["entree", "patio"])?.src,
  ].map((src, i) => src ?? photoItems.find((p) => !usedPhotos.has(p.src))?.src ?? photoItems[i]?.src ?? null);
  const heroPoster = mediaUrl(settings.heroPosterKey) || byCategory(["terrasse", "patio"])?.src || photoItems[0]?.src || null;
  const heroVideo = mediaUrl(settings.heroVideoKey) || null;
  const depositPct = Math.round(settings.depositRate * 100);
  const stats = [
    { value: String(rooms.length), label: t("statRooms") },
    { value: `${depositPct} %`, label: t("statDeposit") },
    { value: settings.checkInTime, label: t("statCheckin", { out: settings.checkOutTime }) },
    { value: String(routing.locales.length), label: t("statLanguages") },
  ];
  const prices = rooms.map((r) => r.basePrice);
  const lodging = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: "Riad Dar Banat",
    alternateName: "Dar Banat",
    description: t("description"),
    url: `${base}${localePath(locale, "")}`,
    ...(heroPoster ? { image: heroPoster.startsWith("http") ? heroPoster : `${base}${heroPoster}` } : {}),
    email: settings.email,
    ...(settings.bookingUrl ? { sameAs: [settings.bookingUrl] } : {}),
    ...(() => {
      const telephones = [settings.phone, settings.phone2].filter(Boolean);
      return telephones.length ? { telephone: telephones } : {};
    })(),
    address: { "@type": "PostalAddress", streetAddress: locale === "en" ? settings.addressEn : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr, addressLocality: "Marrakech", addressCountry: "MA" },
    numberOfRooms: rooms.length,
    ...(prices.length ? { priceRange: `${Math.min(...prices)}–${Math.max(...prices)} ${rooms[0].currency}` } : {}),
    makesOffer: rooms.map((r) => ({
      "@type": "Offer",
      name: r.name,
      url: `${base}${localePath(locale, `/rooms/${r.slug}`)}`,
      price: r.basePrice,
      priceCurrency: r.currency,
      availability: "https://schema.org/InStock",
    })),
  };

  return (
    <>
      <JsonLd data={lodging} />
      <HomeHero
        src={heroPoster ?? ""}
        videoSrc={heroVideo}
        alt={t("heroAlt")}
        title={t("title")}
        lead={t("lead")}
        kicker={t("kicker")}
        scrollCue={t("scrollCue")}
      />

      <div className="wrap relative z-10 -mt-10">
        <Suspense><BookingBar /></Suspense>
      </div>

      <section className="wrap py-24">
        <SectionHead kicker={t("roomsKicker")} title={t("roomsTitle")} lead={t("roomsLead")} />
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {preview.map((room, i) => (
            <Reveal key={room.id} delay={i * 120}>
              <RoomCard room={room} locale={locale} />
            </Reveal>
          ))}
        </div>
        <Reveal delay={150}>
          <p className="mt-10">
            <Link href="/rooms" className="db-btn db-btn--line">
              {t("seeAllRooms")}
            </Link>
          </p>
        </Reveal>

        <div className="db-stats mt-24">
          {stats.map((stat, i) => (
            <Reveal key={stat.label} delay={i * 80}>
              <div className="db-stat">
                <p className="db-stat-value">{stat.value}</p>
                <p className="db-stat-label">{stat.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <PhotoJourney items={journeyItems} label={t("galleryTitle")} />

      <section className="wrap py-24">
        <SectionHead kicker={t("momentsKicker")} title={t("momentsTitle")} />
        <div className="mt-16 grid gap-20">
          {(t.raw("moments") as { title: string; text: string }[]).map((moment, i) => (
            <div key={moment.title} className={`db-moment ${i % 2 === 1 ? "db-moment--flip" : ""}`}>
              <Reveal className="db-moment-media">
                {momentPhotos[i] && (
                  <Image src={momentPhotos[i]} alt={moment.title} width={828} height={787} sizes="(min-width: 860px) 50vw, 100vw" className="db-arch" />
                )}
              </Reveal>
              <Reveal delay={140}>
                <p className="db-moment-num">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="db-moment-title">{moment.title}</h3>
                <p className="db-moment-text">{moment.text}</p>
              </Reveal>
            </div>
          ))}
        </div>
      </section>

      {settings.services.length > 0 && (
        <section className="wrap py-24">
          <SectionHead kicker={t("servicesKicker")} title={t("servicesTitle")} />
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {settings.services.map((service, i) => (
              <Reveal key={`${service.icon}-${i}`} delay={(i % 4) * 80}>
                <div className="db-service">
                  <ServiceIcon name={service.icon} />
                  <p>{locale === "en" ? service.en || service.fr : locale === "es" ? service.es || service.fr : service.fr || service.en}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section data-theme="dark" className="py-24">
        <div className="wrap grid items-center gap-12 md:grid-cols-2">
          <Reveal>
            <SectionHead kicker={t("riadKicker")} title={t("riadTitle")} lead={t("riadLead")} />
            <p className="mt-8">
              <Link href="/riad" className="db-btn db-btn--main">
                {t("riadLink")}
              </Link>
            </p>
          </Reveal>
          {riadPhoto?.src && (
            <Reveal delay={120}>
              <Image src={riadPhoto.src} alt={riadPhoto.alt} width={828} height={787} sizes="(min-width: 768px) 50vw, 100vw" className="db-arch" />
            </Reveal>
          )}
        </div>
      </section>

      <section className="wrap py-24">
        <Reveal>
          <p className="db-statement">{t("statement")}</p>
        </Reveal>
      </section>

      <section data-theme="dark" className="py-24">
        <div className="wrap grid gap-12 md:grid-cols-2">
          <Reveal>
            <SectionHead kicker={t("directKicker")} title={t("directTitle")} />
            <p className="mt-8">
              <Link href="/rooms" className="db-btn db-btn--main">
                {t("directCta")}
              </Link>
            </p>
          </Reveal>
          <Reveal delay={120}>
            <ul className="db-direct-benefits">
              {[t("directBenefitDeposit", { pct: depositPct }), ...(t.raw("directBenefits") as string[]).slice(1)].map((benefit) => (
                <li key={benefit}>
                  <svg viewBox="0 0 40 40" aria-hidden="true">
                    <g fill="none" stroke="currentColor" strokeWidth="1.6">
                      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                        <ellipse key={deg} cx="20" cy="11" rx="4.4" ry="8" transform={`rotate(${deg} 20 20)`} />
                      ))}
                      <circle cx="20" cy="20" r="3" />
                    </g>
                  </svg>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {spaces.length > 0 && (
        <section className="wrap py-24">
          <SectionHead kicker={t("galleryKicker")} title={t("galleryTitle")} />
          <GallerySpaces
            spaces={spaces}
            labels={{
              seeAll: t("gallerySeeAll"),
              all: t("galleryAll"),
              photos: t("galleryPhotos"),
              close: t("galleryClose"),
              back: t("galleryBack"),
            }}
          />
        </section>
      )}
    </>
  );
}
