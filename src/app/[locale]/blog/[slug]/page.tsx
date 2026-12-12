import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPost, longDate, postSlugs } from "@/content/blog";
import { localePath, routing } from "@/i18n/routing";
import { mediaUrl } from "@/lib/media";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/site/JsonLd";

type Props = { params: Promise<{ locale: string; slug: string }> };
const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const dynamicParams = false;
export const generateStaticParams = () => routing.locales.flatMap((locale) => postSlugs().map((slug) => ({ locale, slug })));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = getPost(slug, locale);
  if (!post) return {};
  const meta = pageMetadata({ locale, path: `/blog/${slug}`, title: post.title, description: post.description, imageKey: post.cover });
  return { ...meta, openGraph: { ...meta.openGraph, type: "article", publishedTime: post.published, modifiedTime: post.updated ?? post.published } };
}

export default async function BlogPost({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = getPost(slug, locale);
  if (!post) notFound();
  const t = await getTranslations("blog");
  const url = `${base}${localePath(locale, `/blog/${slug}`)}`;
  const cover = mediaUrl(post.cover);
  const coverAbs = cover.startsWith("http") ? cover : `${base}${cover}`;

  return (
    <article className="wrap bl-post">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          abstract: post.answer,
          image: coverAbs,
          url,
          mainEntityOfPage: url,
          inLanguage: locale,
          datePublished: post.published,
          dateModified: post.updated ?? post.published,
          author: { "@type": "Organization", name: "Riad Dar Banat", url: `${base}${localePath(locale, "")}` },
          publisher: { "@id": `${base}/#riad` },
          ...(post.sources.length ? { citation: post.sources.map((s) => s.url) } : {}),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Riad Dar Banat", item: `${base}${localePath(locale, "")}` },
            { "@type": "ListItem", position: 2, name: t("title"), item: `${base}${localePath(locale, "/blog")}` },
            { "@type": "ListItem", position: 3, name: post.title, item: url },
          ],
        }}
      />
      <Link href="/blog" className="db-btn db-btn--text">{t("back")}</Link>
      <header className="bl-post-head">
        <p className="bl-meta">
          <time dateTime={post.published}>{t("published", { date: longDate(post.published, locale) })}</time> · {t("minutes", { n: post.minutes })}
        </p>
        <h1 className="text-display-l">{post.title}</h1>
        <p className="bl-answer">{post.answer}</p>
      </header>
      <figure className="bl-cover">
        <Image src={cover} alt={post.coverAlt} fill sizes="(min-width: 1100px) 1000px, 100vw" priority />
      </figure>
      <div className="bl-body">
        {post.body.map((b, i) =>
          "h2" in b ? <h2 key={i}>{b.h2}</h2> : "p" in b ? <p key={i}>{b.p}</p> : <ul key={i}>{b.ul.map((li) => <li key={li}>{li}</li>)}</ul>,
        )}
        {post.sources.length > 0 && (
          <aside className="bl-sources">
            <h2>{t("sources")}</h2>
            <ul>
              {post.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
      <section className="bl-book" aria-labelledby="bl-book-t">
        <h2 id="bl-book-t" className="text-display-s">{t("bookTitle")}</h2>
        <p>{t("bookLead")}</p>
        <Link href="/rooms" className="db-btn db-btn--main">{t("bookCta")}</Link>
      </section>
    </article>
  );
}
