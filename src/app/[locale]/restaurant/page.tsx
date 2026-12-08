import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Reveal } from "@/components/site/Reveal";
import { SectionHead } from "@/components/site/SectionHead";
import { getGallery } from "@/lib/gallery";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "restaurant" });
  return pageMetadata({ locale, path: "/restaurant", title: t("title"), description: t("description") });
}

// The riad table: breakfast, Moroccan dishes and tea — photos from the
// admin gallery (cuisine, petit-déjeuner, patio, terrasse), no prices.
export default async function RestaurantPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, gallery] = await Promise.all([getTranslations("restaurant"), getGallery(locale)]);
  const moments = t.raw("moments") as { title: string; text: string }[];
  const dishes = t.raw("dishes") as { name: string; text: string }[];

  const byCat = (cats: string[]) => gallery.filter((g) => cats.includes(g.category));
  const used = new Set<string>();
  const pick = (cats: string[]) => {
    const found = byCat(cats).find((g) => !used.has(g.id));
    if (found) used.add(found.id);
    return found;
  };
  const hero = pick(["petit-dejeuner", "cuisine", "patio"]);
  const momentPhotos = [pick(["petit-dejeuner", "cuisine"]), pick(["cuisine", "salons"]), pick(["patio", "terrasse"])];
  const stripPhotos = byCat(["cuisine", "petit-dejeuner", "patio", "terrasse"]).filter((g) => !used.has(g.id)).slice(0, 4);

  return (
    <>
      <section className="wrap pb-16 pt-36">
        <p className="db-kicker">{t("kicker")}</p>
        <h1 className="text-display-l">{t("title")}</h1>
        <p className="mt-6 max-w-[60ch] text-lead text-ink-muted">{t("lead")}</p>
        {hero && (
          <Reveal>
            <div className="db-restaurant-hero mt-12">
              <Image src={hero.src} alt={hero.alt} width={1920} height={1280} sizes="(max-width: 768px) 100vw, 1200px" className="db-arch" priority />
            </div>
          </Reveal>
        )}
      </section>

      <section className="wrap pb-24">
        <SectionHead kicker={t("kicker")} title={t("momentsTitle")} />
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          {moments.map((m, i) => (
            <Reveal key={m.title}>
              <article>
                {momentPhotos[i] && (
                  <Image src={momentPhotos[i].src} alt={momentPhotos[i].alt} width={960} height={720} sizes="(max-width: 768px) 100vw, 400px" className="db-arch" />
                )}
                <p className="db-journey-num mt-5" dir="ltr">{`0${i + 1}`}</p>
                <h2 className="text-display-m mt-2">{m.title}</h2>
                <p className="mt-3 text-ink-muted">{m.text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="wrap pb-24">
        <SectionHead kicker={t("kicker")} title={t("dishesTitle")} />
        <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {dishes.map((d) => (
            <article key={d.name} className="border-t border-line pt-6">
              <h3 className="text-display-m">{d.name}</h3>
              <p className="mt-2 text-ink-muted">{d.text}</p>
            </article>
          ))}
        </div>
        {stripPhotos.length > 0 && (
          <div className="mt-14 grid grid-cols-2 gap-4 md:grid-cols-4">
            {stripPhotos.map((g) => (
              <Image key={g.id} src={g.src} alt={g.alt} width={640} height={480} sizes="(max-width: 768px) 50vw, 300px" className="db-arch" />
            ))}
          </div>
        )}
        <p className="mt-12 max-w-[60ch] text-lead text-ink-muted">{t("note")}</p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/rooms" className="db-btn db-btn--main">{t("cta")}</Link>
          <Link href="/contact" className="db-btn db-btn--text">{t("ctaContact")}</Link>
        </div>
      </section>
    </>
  );
}
