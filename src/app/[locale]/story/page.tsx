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
  const t = await getTranslations({ locale, namespace: "story" });
  return pageMetadata({ locale, path: "/story", title: t("title"), description: t("description") });
}

const CHAPTER_CATEGORIES = [["patio", "entree"], ["salons", "vie-du-riad"], ["details", "hammam"], ["terrasse", "patio"]];

export default async function StoryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, gallery] = await Promise.all([getTranslations("story"), getGallery(locale)]);
  const chaptersRaw = t.raw("chapters") as { label: string; title: string; text: string }[];
  const numbers = t.raw("numbers") as { value: string; label: string }[];
  const used = new Set<string>();
  const pick = (cats: string[]) => {
    const photo =
      cats.map((c) => gallery.find((g) => g.category === c && g.src && !used.has(g.src))).find(Boolean) ??
      gallery.find((g) => g.src && !used.has(g.src));
    if (photo) used.add(photo.src);
    return photo;
  };
  const hero = pick(["patio"]);
  const chapters = chaptersRaw.map((c, i) => ({ ...c, photo: pick(CHAPTER_CATEGORIES[i] ?? []) }));

  return (
    <>
      <section className="wrap pb-10 pt-36">
        <p className="db-story-kicker">{t("kicker")}</p>
        <h1 className="text-display-l">{t("title")}</h1>
        <p className="mt-6 max-w-2xl text-lg text-ink/75">{t("lead")}</p>
      </section>

      {hero && (
        <section className="wrap">
          <Reveal>
            <div className="db-story-hero">
              <Image src={hero.src} alt={hero.alt || t("title")} width={1600} height={900} sizes="100vw" className="db-story-hero-img" priority />
            </div>
          </Reveal>
        </section>
      )}

      <section className="wrap py-20">
        <div className="db-story-numbers">
          {numbers.map((n) => (
            <div key={n.label} className="db-story-number">
              <strong>{n.value}</strong>
              <span>{n.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap pb-24">
        {chapters.map((c, i) => (
          <Reveal key={c.label}>
            <article className={i % 2 === 1 ? "db-story-chapter db-story-chapter--flip" : "db-story-chapter"}>
              {c.photo && (
                <div className="db-story-photo">
                  <Image src={c.photo.src} alt={c.photo.alt || c.title} width={1000} height={760} sizes="(max-width: 900px) 100vw, 50vw" />
                </div>
              )}
              <div className="db-story-text">
                <p className="db-story-kicker">{String(i + 1).padStart(2, "0")} · {c.label}</p>
                <h2>{c.title}</h2>
                <p>{c.text}</p>
              </div>
            </article>
          </Reveal>
        ))}

        <Reveal>
          <div className="db-story-cta">
            <h2>{t("ctaTitle")}</h2>
            <p>{t("ctaText")}</p>
            <Link href="/rooms" className="db-btn db-btn--main">{t("cta")}</Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
