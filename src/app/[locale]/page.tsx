import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { BookingBar } from "@/components/site/BookingBar";
import { HomeHero } from "@/components/site/HomeHero";
import { JsonLd } from "@/components/site/JsonLd";
import { RoomIndex, type RoomIndexItem } from "@/components/site/RoomIndex";
import { Link } from "@/i18n/navigation";
import { getGallery } from "@/lib/gallery";
import { mediaUrl } from "@/lib/media";
import { localePath } from "@/i18n/routing";
import { formatPrice } from "@/lib/format";
import { getRooms } from "@/lib/rooms";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { GuestReviews, ReviewScore } from "@/components/site/GuestReviews";
import { ServiceIcon } from "@/components/site/ServiceIcon";

const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
/** The riad's own accounts and public listings on other sites (checked: same name and address). Add Google Maps once known. */
const RIAD_PROFILES = [
  "https://www.instagram.com/riad.dar.banat/",
  "https://www.facebook.com/riad.dar.banat/",
  "https://www.airbnb.com/rooms/1839206028077885484",
  "https://www.expedia.co.uk/Riad-Dar-Banat.h140130412.Hotel-Information",
];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const meta = pageMetadata({ locale, path: "", title: t("seoTitle"), description: t("description") });
  // The home title already leads with the brand; keep the layout template from appending it again.
  return { ...meta, title: { absolute: t("seoTitle") } };
}

const serviceLabelOf = (s: { fr: string; en: string; es?: string }, locale: string) => (locale === "en" ? s.en || s.fr : locale === "es" ? s.es || s.fr : s.fr || s.en);

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, rooms, gallery, settings] = await Promise.all([
    getTranslations("home"),
    getRooms(locale),
    getGallery(locale),
    getSettings(),
  ]);
  const usedPhotos = new Set<string>();
  const byCategory = (cats: string[]) => {
    const found = cats.map((c) => gallery.find((g) => g.category === c && g.src && !usedPhotos.has(g.src))).find(Boolean);
    if (found) usedPhotos.add(found.src);
    return found;
  };
  const riadPhoto = byCategory(["patio", "house"]) ?? gallery[0];
  const photoItems = gallery.filter((g) => g.src).map((g) => ({ src: g.src as string, alt: g.alt }));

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
  const prices = rooms.map((r) => r.basePrice);
  // gives the site its name in search results ("Riad Dar Banat") and ties it to the riad below
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${base}/#website`,
    name: "Riad Dar Banat",
    alternateName: ["Dar Banat", "Riad Dar Banat Marrakech"],
    url: `${base}/`,
    inLanguage: ["fr", "en", "es"],
    publisher: { "@id": `${base}/#riad` },
  };
  const lodging = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": `${base}/#riad`,
    name: "Riad Dar Banat",
    alternateName: "Dar Banat",
    description: t("description"),
    url: `${base}${localePath(locale, "")}`,
    ...(heroPoster ? { image: heroPoster.startsWith("http") ? heroPoster : `${base}${heroPoster}` } : {}),
    email: settings.email,
    // the riad's own listings elsewhere: tells search engines they are the same place as this site
    sameAs: [settings.bookingUrl, ...RIAD_PROFILES].filter(Boolean),
    ...(() => {
      const telephones = [settings.phone, settings.phone2].filter(Boolean);
      return telephones.length ? { telephone: telephones } : {};
    })(),
    address: { "@type": "PostalAddress", streetAddress: locale === "en" ? settings.addressEn : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr, addressLocality: "Marrakech", addressCountry: "MA" },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Riad Dar Banat, Marrakech")}`,
    ...(settings.checkInTime ? { checkinTime: settings.checkInTime } : {}),
    ...(settings.checkOutTime ? { checkoutTime: settings.checkOutTime } : {}),
    ...(settings.services.length
      ? { amenityFeature: settings.services.map((s) => ({ "@type": "LocationFeatureSpecification", name: serviceLabelOf(s, locale), value: true })) }
      : {}),
    // the guest score the owner copied from Booking.com (out of 10), only when both numbers are set
    ...(Number(settings.reviewScore.replace(",", ".")) > 0 && settings.reviewCount > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(settings.reviewScore.replace(",", ".")), bestRating: 10, worstRating: 1, reviewCount: settings.reviewCount } }
      : {}),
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

  const address = locale === "en" ? settings.addressEn : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr;
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Riad Dar Banat, ${address}, Marrakech`)}`;
  const waNumber = (settings.whatsapp || settings.phone).replace(/\D/g, "");
  const tRooms = await getTranslations("rooms");
  const roomItems: RoomIndexItem[] = rooms.map((r) => ({
    slug: r.slug,
    name: r.name,
    meta: [tRooms("guests", { count: r.maxAdults }), r.sizeM2 ? tRooms("size", { size: r.sizeM2 }) : ""].filter(Boolean).join(" · "),
    price: t("roomsFrom", { price: formatPrice(r.basePrice, r.currency, locale) }),
    cover: r.cover ?? r.images[0] ?? "",
  }));
  const moments = t.raw("moments") as { title: string; text: string }[];
  const serviceLabel = (s: (typeof settings.services)[number]) => (locale === "en" ? s.en || s.fr : locale === "es" ? s.es || s.fr : s.fr || s.en);

  return (
    <>
      <JsonLd data={website} />
      <JsonLd data={lodging} />
      <HomeHero src={heroPoster ?? ""} videoSrc={heroVideo} alt={t("heroAlt")} title={t("title")} lead={t("lead")} kicker={t("kicker")} scrollCue={t("scrollCue")} />

      <div className="wrap relative z-10 -mt-10">
        <Suspense>
          <BookingBar />
        </Suspense>
      </div>

      {roomItems.length > 0 && (
        <section className="wrap dh-section">
          <div className="dh-head">
            <h2 className="text-display-l">{t("roomsHeading", { count: rooms.length })}</h2>
            <p className="dh-head-lead">{t("roomsIntro")}</p>
          </div>
          <RoomIndex rooms={roomItems} />
          <p className="mt-10">
            <Link href="/rooms" className="db-btn db-btn--line">
              {t("roomsCompare")}
            </Link>
          </p>
        </section>
      )}


      <section className="wrap dh-section">
        <p className="db-home-buyout-kicker">{t("buyout.kicker")}</p>
        <h2 className="text-display-l">{t("buyout.title")}</h2>
        <article className="db-home-buyout">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl("gallery/patio-02.webp")} alt={t("buyout.title")} loading="lazy" />
          <div className="db-home-buyout-in">
            <h3>{t("buyout.sub")}</h3>
            <p>{t("buyout.text")}</p>
            <ul>
              {(t.raw("buyout.items") as string[]).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="db-home-buyout-bottom">
              <div className="db-home-buyout-price">{t("buyout.price")}<small>{t("buyout.perNight")}</small></div>
              <Link href="/rooms" className="db-buyout-row-btn">{t("buyout.discover")}</Link>
            </div>
          </div>
        </article>
      </section>

      <section className="dh-section dh-day">
        <h2 className="wrap text-display-l">{t("dayTitle")}</h2>
        {momentPhotos[0] && (
          <figure className="dh-day-wide">
            <Image src={momentPhotos[0]} alt={moments[0]?.title ?? ""} width={1920} height={960} sizes="100vw" />
          </figure>
        )}
        <div className="wrap dh-day-grid">
          <div className="dh-day-lead">
            <h3 className="text-display-s">{moments[0]?.title}</h3>
            <p>{moments[0]?.text}</p>
          </div>
          {moments.slice(1, 3).map((m, i) =>
            momentPhotos[i + 1] ? (
              <figure key={m.title} className="dh-day-card">
                <Image src={momentPhotos[i + 1] as string} alt={m.title} width={828} height={1035} sizes="(min-width: 900px) 33vw, 100vw" />
                <figcaption>
                  <h3 className="text-display-s">{m.title}</h3>
                  <p>{m.text}</p>
                </figcaption>
              </figure>
            ) : null,
          )}
        </div>
        <p className="wrap mt-10">
          <Link href="/gallery" className="db-btn db-btn--text">
            {t("gallerySeeAll")}
          </Link>
        </p>
      </section>

      <section data-theme="dark" className="dh-section">
        <div className="wrap dh-house">
          <div>
            <h2 className="text-display-l">{t("houseTitle")}</h2>
            <p className="dh-head-lead">{t("houseText")}</p>
            {settings.services.length > 0 && (
              <ul className="dh-services">
                {settings.services.map((service, i) => (
                  <li key={`${service.icon}-${i}`}>
                    <ServiceIcon name={service.icon} />
                    <span>{serviceLabel(service)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-10">
              <Link href="/riad" className="db-btn db-btn--main">
                {t("riadLink")}
              </Link>
            </p>
          </div>
          {riadPhoto?.src && (
            <Image src={riadPhoto.src} alt={riadPhoto.alt} width={828} height={1035} sizes="(min-width: 900px) 42vw, 100vw" className="db-arch dh-house-arch" />
          )}
        </div>
      </section>

      <GuestReviews settings={settings} locale={locale} className="wrap dh-section" />

      <section className="wrap dh-section">
        <h2 className="text-display-l">{t("practicalTitle")}</h2>
        <dl className="dh-facts">
          <div>
            <dt>{t("practicalAddress")}</dt>
            <dd>
              {address}
              <a href={mapHref} target="_blank" rel="noreferrer" className="db-btn db-btn--text">
                {t("practicalMap")}
              </a>
            </dd>
          </div>
          <div>
            <dt>{t("practicalHours")}</dt>
            <dd>{t("practicalHoursLine", { in: settings.checkInTime, out: settings.checkOutTime })}</dd>
          </div>
          <div>
            <dt>{t("practicalContact")}</dt>
            <dd>
              {settings.phone && <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}>{settings.phone}</a>}
              {waNumber && (
                <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noreferrer" className="db-btn db-btn--text">
                  {t("practicalWhatsapp")}
                </a>
              )}
            </dd>
          </div>
        </dl>
        <div className="dh-direct">
          <div>
            <h2 className="text-display-m">{t("directHeading")}</h2>
            <p>{t("directLine", { pct: depositPct })}</p>
            <ReviewScore settings={settings} locale={locale} />
          </div>
          <Link href="/rooms" className="db-btn db-btn--main">
            {t("directCta")}
          </Link>
        </div>
      </section>
    </>
  );
}
