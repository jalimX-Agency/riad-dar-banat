import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Reveal } from "@/components/site/Reveal";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "story" });
  return pageMetadata({ locale, path: "/story", title: t("title"), description: t("description") });
}

export default async function StoryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("story");
  const chapters = t.raw("chapters") as { label: string; title: string; text: string }[];
  const numbers = t.raw("numbers") as { value: string; label: string }[];
  return (
    <>
      <section className="wrap pb-16 pt-40">
        <p className="db-story2-kicker">{t("kicker")}</p>
        <h1 className="db-story2-title">{t("title")}</h1>
        <p className="db-story2-lead">{t("lead")}</p>
      </section>

      <section className="wrap">
        <div className="db-story2-numbers">
          {numbers.map((n) => (
            <div key={n.label} className="db-story2-number"><strong>{n.value}</strong><span>{n.label}</span></div>
          ))}
        </div>
      </section>

      <section className="wrap py-24">
        {chapters.map((c, i) => (
          <Reveal key={c.label}>
            <article className="db-story2-chapter">
              <span className="db-story2-index" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
              <div className="db-story2-body">
                <p className="db-story2-kicker">{c.label}</p>
                <h2>{c.title}</h2>
                <p>{c.text}</p>
              </div>
            </article>
          </Reveal>
        ))}
        <Reveal>
          <div className="db-story2-cta">
            <h2>{t("ctaTitle")}</h2>
            <p>{t("ctaText")}</p>
            <Link href="/rooms" className="db-btn db-btn--main">{t("cta")}</Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
