import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Reveal } from "@/components/site/Reveal";
import { getGallery } from "@/lib/gallery";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "restaurant" });
  return pageMetadata({ locale, path: "/restaurant", title: t("title"), description: t("description") });
}

// The riad table, 2030 editorial design: dark hero with outline type,
// arched photo trio, dish marquee, numbered moments, dark dish list.
// Photos come from the admin gallery; no prices anywhere.
export default async function RestaurantPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, gallery] = await Promise.all([getTranslations("restaurant"), getGallery(locale)]);
  const moments = t.raw("moments") as { title: string; text: string }[];
  const dishes = t.raw("dishes") as { name: string; text: string }[];

  // Each photo must literally show what its text claims (house rule), so
  // slots name their photo by gallery key, with a category fallback in
  // priority order if the admin ever removes that photo.
  const used = new Set<string>();
  const pick = (key: string, cats: string[]) => {
    const byKey = gallery.find((g) => g.key === key && !used.has(g.id));
    const found =
      byKey ??
      cats
        .map((cat) => gallery.find((g) => g.category === cat && !used.has(g.id)))
        .find((g) => g !== undefined);
    if (found) used.add(found.id);
    return found;
  };
  // Moroccan cooking photos (admin gallery, category "restaurant") so
  // every photo literally shows the dish its text names.
  const hero = pick("gallery/restaurant-tagine.webp", ["restaurant", "petit-dejeuner"]);
  const trio = [
    pick("gallery/restaurant-breakfast.webp", ["restaurant", "petit-dejeuner"]),
    pick("gallery/restaurant-couscous.webp", ["restaurant", "cuisine"]),
    pick("gallery/restaurant-pastilla.webp", ["restaurant", "cuisine"]),
  ];
  const momentPhotos = [
    pick("gallery/restaurant-msemen.webp", ["restaurant", "petit-dejeuner"]),
    pick("gallery/restaurant-harira.webp", ["restaurant", "cuisine"]),
    pick("gallery/restaurant-tea.webp", ["restaurant", "patio"]),
  ];

  const marquee = dishes.map((d) => d.name).join("  ·  ");

  return (
    <>
      <section className="db-rest-hero">
        {hero && (
          <div className="db-rest-hero-media">
            <Image src={hero.src} alt={hero.alt} width={1920} height={1280} sizes="100vw" priority />
          </div>
        )}
        <div className="db-rest-hero-shade" />
        <div className="wrap db-rest-hero-inner">
          <p className="db-kicker">{t("kicker")}</p>
          <h1 className="db-rest-outline">
            {t("outlineA")} <span className="db-rest-outline-solid">{t("outlineB")}</span>
          </h1>
          <p className="db-rest-hero-lead">{t("lead")}</p>
          <div className="db-rest-trio">
            {trio[0] && (
              <figure className="tall db-rest-frame">
                <Image src={trio[0].src} alt={trio[0].alt} width={720} height={980} sizes="(max-width: 760px) 50vw, 360px" />
              </figure>
            )}
            {trio[1] && (
              <figure className="wide db-rest-frame">
                <Image src={trio[1].src} alt={trio[1].alt} width={960} height={820} sizes="(max-width: 760px) 100vw, 480px" />
              </figure>
            )}
            {trio[2] && (
              <figure className="tall db-rest-frame">
                <Image src={trio[2].src} alt={trio[2].alt} width={720} height={980} sizes="(max-width: 760px) 50vw, 360px" />
              </figure>
            )}
          </div>
        </div>
        <div className="db-rest-marquee" aria-hidden="true">
          <div className="db-rest-marquee-track">
            <span>{marquee}</span>
            <span>{marquee}</span>
          </div>
        </div>
      </section>

      <section className="wrap pb-24 pt-20">
        <h2 className="text-display-l">{t("momentsTitle")}</h2>
        <div className="mt-6">
          {moments.map((m, i) => (
            <Reveal key={m.title}>
              <article className="db-rest-moment">
                <p className="db-rest-moment-num" dir="ltr">{`0${i + 1}`}</p>
                <div>
                  <h3 className="text-display-m">{m.title}</h3>
                  <p className="mt-3 max-w-[44ch] text-ink-muted">{m.text}</p>
                </div>
                {momentPhotos[i] && (
                  <figure className="db-rest-frame">
                    <Image src={momentPhotos[i].src} alt={momentPhotos[i].alt} width={960} height={720} sizes="(max-width: 760px) 100vw, 440px" />
                  </figure>
                )}
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="db-rest-dishes">
        <div className="wrap py-24">
          <p className="db-kicker">{t("kicker")}</p>
          <h2 className="text-display-l">{t("dishesTitle")}</h2>
          <div className="mt-10">
            {dishes.map((d) => (
              <article key={d.name} className="db-rest-dish">
                <h3 className="db-rest-dish-name">{d.name}</h3>
                <span className="db-rest-dish-dots" aria-hidden="true" />
                <p className="db-rest-dish-text">{d.text}</p>
              </article>
            ))}
          </div>
          <p className="mt-12 max-w-[60ch] text-lead" style={{ color: "rgba(243,234,216,.85)" }}>{t("note")}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/rooms" className="db-btn db-btn--main">{t("cta")}</Link>
            <Link href="/contact" className="db-btn db-btn--text">{t("ctaContact")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
