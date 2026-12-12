import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPosts, longDate } from "@/content/blog";
import { localePath } from "@/i18n/routing";
import { mediaUrl } from "@/lib/media";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/site/JsonLd";

type Props = { params: Promise<{ locale: string }> };
const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "blog" });
  return pageMetadata({ locale, path: "/blog", title: t("title"), description: t("description") });
}

export default async function BlogIndex({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("blog");
  const posts = getPosts(locale);
  const [lead, ...rest] = posts;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: `Riad Dar Banat · ${t("title")}`,
          description: t("description"),
          url: `${base}${localePath(locale, "/blog")}`,
          inLanguage: locale,
          publisher: { "@id": `${base}/#riad` },
          blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${base}${localePath(locale, `/blog/${p.slug}`)}`, datePublished: p.published })),
        }}
      />
      <section className="wrap st-intro">
        <h1 className="text-display-l">{t("title")}</h1>
        <p className="st-lead">{t("lead")}</p>
      </section>

      <section className="wrap bl-list" aria-label={t("title")}>
        {!lead && <p className="st-lead">{t("empty")}</p>}
        {lead && (
          <article className="bl-lead">
            <Link href={`/blog/${lead.slug}`} className="bl-lead-img" tabIndex={-1} aria-hidden="true">
              <Image src={mediaUrl(lead.cover)} alt="" fill sizes="(min-width: 900px) 55vw, 100vw" priority />
            </Link>
            <div className="bl-lead-text">
              <p className="bl-meta">
                <time dateTime={lead.published}>{longDate(lead.published, locale)}</time> · {t("minutes", { n: lead.minutes })}
              </p>
              <h2 className="text-display-m">
                <Link href={`/blog/${lead.slug}`}>{lead.title}</Link>
              </h2>
              <p className="bl-desc">{lead.description}</p>
              <Link href={`/blog/${lead.slug}`} className="db-btn db-btn--text">{t("readMore")}</Link>
            </div>
          </article>
        )}
        {rest.length > 0 && (
          <ul className="bl-rest">
            {rest.map((p) => (
              <li key={p.slug}>
                <p className="bl-meta">
                  <time dateTime={p.published}>{longDate(p.published, locale)}</time> · {t("minutes", { n: p.minutes })}
                </p>
                <h2 className="bl-rest-title">
                  <Link href={`/blog/${p.slug}`}>{p.title}</Link>
                </h2>
                <p className="bl-desc">{p.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
