import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Reveal } from "@/components/site/Reveal";
import { getGallery } from "@/lib/gallery";
import { photoPicker } from "@/lib/gallery-pick";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "restaurant" });
  return pageMetadata({ locale, path: "/restaurant", title: t("title"), description: t("description") });
}

// The riad table: one full-bleed dish, the three moments of the day side by
// side, then the menu on the courtyard green. Every photo shows the dish its
// text names (admin gallery, category "restaurant"). No prices.
export default async function RestaurantPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, gallery] = await Promise.all([getTranslations("restaurant"), getGallery(locale)]);
  const moments = t.raw("moments") as { title: string; text: string }[];
  const menu = t.raw("menuCategories") as { title: string; items: { name: string; text: string }[] }[];
  const pick = photoPicker(gallery);
  const hero = pick(["restaurant-tagine"], ["restaurant", "cuisine"]);
  const momentPhotos = [
    pick(["restaurant-breakfast", "restaurant-msemen"], ["petit-dejeuner", "restaurant"]),
    pick(["restaurant-couscous", "restaurant-pastilla"], ["restaurant", "cuisine"]),
    pick(["restaurant-tea"], ["restaurant", "patio"]),
  ];

  return (
    <>
      <section className="wrap st-intro">
        <h1 className="text-display-l">{`${t("outlineA")} ${t("outlineB")}`}</h1>
        <p className="st-lead">{t("lead")}</p>
      </section>

      {hero && (
        <figure className="db-wide">
          <Image src={hero.src} alt={hero.alt} fill sizes="100vw" priority />
        </figure>
      )}

      <section className="wrap py-24">
        <h2 className="text-display-m">{t("momentsTitle")}</h2>
        <div className="rs-moments">
          {moments.map((m, i) => {
            const photo = momentPhotos[i];
            return (
              <Reveal key={m.title} className="rs-moment">
                {photo && (
                  <figure className="rs-photo">
                    <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 900px) 30vw, 100vw" />
                  </figure>
                )}
                <h3 className="rs-title">{m.title}</h3>
                <p className="rs-text">{m.text}</p>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section data-theme="dark" className="bg-ground text-ink">
        <div className="wrap py-24">
          <h2 className="text-display-m">{t("menuTitle")}</h2>
          <div className="rs-menu">
            {menu.map((cat) => (
              <section key={cat.title} aria-labelledby={`menu-${cat.title}`}>
                <h3 id={`menu-${cat.title}`} className="rs-cat">{cat.title}</h3>
                <ul className="rs-items">
                  {cat.items.map((d) => (
                    <li key={d.name}>
                      <span className="rs-dish">{d.name}</span>
                      <span className="rs-desc">{d.text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className="mt-16 max-w-[60ch] text-lead text-ink-muted">{t("note")}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/rooms" className="db-btn db-btn--main">{t("cta")}</Link>
            <Link href="/contact" className="db-btn db-btn--line">{t("ctaContact")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
