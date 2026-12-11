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
  const t = await getTranslations({ locale, namespace: "story" });
  return pageMetadata({ locale, path: "/story", title: t("title"), description: t("description") });
}

// Each chapter shows what it tells: the house, the welcome, the craft, the
// terrace today. Named files first, then the category.
const CHAPTER_PHOTOS: { files: string[]; cats: string[] }[] = [
  { files: ["patio-01"], cats: ["patio"] },
  { files: ["vie-du-riad-01", "restaurant-tea"], cats: ["vie-du-riad"] },
  { files: ["details-01"], cats: ["details", "salons"] },
  { files: ["terrasse-13", "strip-01"], cats: ["terrasse"] },
];

export default async function StoryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, gallery] = await Promise.all([getTranslations("story"), getGallery(locale)]);
  const chapters = t.raw("chapters") as { label: string; title: string; text: string }[];
  const pick = photoPicker(gallery);
  const door = pick(["entree-01"], ["entree"]);
  const photos = CHAPTER_PHOTOS.map((p) => pick(p.files, p.cats));
  const last = chapters.length - 1;

  return (
    <>
      <section className="wrap st-intro">
        <h1 className="text-display-l">{t("title")}</h1>
        <p className="st-lead">{t("lead")}</p>
      </section>

      {door && (
        <figure className="db-wide">
          <Image src={door.src} alt={door.alt} fill sizes="100vw" priority />
        </figure>
      )}

      {chapters.map((c, i) => {
        const photo = photos[i];
        const arch = i === last;
        return (
          <section
            key={c.title}
            className={i % 2 ? "dd-moment dd-moment--dusk" : "dd-moment"}
            aria-labelledby={`story-${i}`}
          >
            <div className={i % 2 ? "wrap dd-moment-in is-flipped" : "wrap dd-moment-in"}>
              <Reveal className="dd-moment-text">
                <h2 id={`story-${i}`} className="dd-title st-title">{c.title}</h2>
                <p className="dd-text">{c.text}</p>
              </Reveal>
              {photo && (
                <figure className={arch ? "dd-photo dd-photo--arch" : "dd-photo"}>
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(min-width: 900px) 55vw, 100vw"
                    className={arch ? "db-arch" : undefined}
                  />
                </figure>
              )}
            </div>
          </section>
        );
      })}

      <section data-theme="dark" className="bg-ground text-ink">
        <div className="wrap py-24 text-center">
          <h2 className="text-display-m">{t("ctaTitle")}</h2>
          <p className="mx-auto mt-4 max-w-xl text-ink-muted">{t("ctaText")}</p>
          <div className="mt-8 flex justify-center">
            <Link href="/rooms" className="db-btn db-btn--main">{t("cta")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
