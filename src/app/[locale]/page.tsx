import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookingBar } from "@/components/site/BookingBar";
import { CountUp } from "@/components/site/CountUp";
import { HomeHero } from "@/components/site/HomeHero";
import { JsonLd } from "@/components/site/JsonLd";
import { Marquee } from "@/components/site/Marquee";
import { Parallax } from "@/components/site/Parallax";
import { PhotoMarquee } from "@/components/site/PhotoMarquee";
import { Reveal } from "@/components/site/Reveal";
import { RoomCard } from "@/components/site/RoomCard";
import { SectionHead } from "@/components/site/SectionHead";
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
  const photoItems = gallery.filter((g) => g.src).map((g) => ({ src: g.src as string, alt: g.alt }));
  const momentPhotos = ["gallery/terrace-01.webp", "gallery/courtyard-01.webp", "gallery/house-01.webp"].map((key) => mediaUrl(key));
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

      <div className="mt-16">
        <Marquee items={t.raw("marquee") as string[]} />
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
          {(t.raw("stats") as { value: number; suffix: string; label: string }[]).map((stat, i) => (
            <Reveal key={stat.label} delay={i * 110}>
              <div className="db-stat">
                <p className="db-stat-value">
                  <CountUp value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="db-stat-label">{stat.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <PhotoMarquee items={photoItems} />

      <section className="wrap py-24">
        <SectionHead kicker={t("momentsKicker")} title={t("momentsTitle")} />
        <div className="mt-16 grid gap-20">
          {(t.raw("moments") as { title: string; text: string }[]).map((moment, i) => (
            <div key={moment.title} className={`db-moment ${i % 2 === 1 ? "db-moment--flip" : ""}`}>
              <Reveal className="db-moment-media">
                <Parallax>
                  <Image src={momentPhotos[i]} alt={moment.title} width={828} height={787} sizes="(min-width: 860px) 50vw, 100vw" className="db-arch" />
                </Parallax>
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
            <Reveal delay={140}>
              <Parallax>
                <Image src={riadPhoto.src} alt={riadPhoto.alt} width={828} height={787} sizes="(min-width: 768px) 50vw, 100vw" className="db-arch" />
              </Parallax>
            </Reveal>
          )}
        </div>
      </section>

      <section data-theme="dark" className="py-28">
        <div className="wrap">
          <Reveal>
            <p className="db-statement">{t("statement")}</p>
          </Reveal>
          <div className="mt-16 grid gap-12 md:grid-cols-2">
            <Reveal>
              <SectionHead kicker={t("directKicker")} title={t("directTitle")} />
              <p className="mt-8">
                <Link href="/book" className="db-nav-cta" style={{ display: "inline-flex" }}>
                  <span>{t("directCta")}</span>
                  <span className="db-nav-cta-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </p>
            </Reveal>
            <Reveal delay={140}>
              <ul className="db-direct-benefits">
                {(t.raw("directBenefits") as string[]).map((benefit) => (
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
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="wrap py-24">
          <SectionHead kicker={t("galleryKicker")} title={t("galleryTitle")} />
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {gallery.slice(0, 4).map((g, i) =>
              g.src ? (
                <Reveal key={g.id} delay={i * 100} className="db-gallery-item">
                  <Image src={g.src} alt={g.alt} width={620} height={620} sizes="(min-width: 768px) 25vw, 50vw" className="db-gallery-img aspect-square w-full object-cover" />
                </Reveal>
              ) : null,
            )}
          </div>
        </section>
      )}
    </>
  );
}
