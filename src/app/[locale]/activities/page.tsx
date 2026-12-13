import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Reveal } from "@/components/site/Reveal";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/media";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "activities" });
  return pageMetadata({ locale, path: "/activities", title: t("title"), description: t("description") });
}

type Row = { name: string; detail: string; price: string };
type Highlight = { icon: string; title: string; text: string };

export default async function ActivitiesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings] = await Promise.all([getTranslations("activities"), getSettings()]);
  const wa = settings.whatsapp
    ? `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(t("waText"))}`
    : "/contact";
  const highlights = t.raw("highlights") as Highlight[];
  const agafayRows = t.raw("agafayRows") as Row[];
  const packs = t.raw("packs") as Row[];
  const gallery = ["activities-para-hero", "activities-para-sunset", "activities-para-selfie", "activities-para-tandem", "activities-agafay"];
  return (
    <div className="db-lux">
      <header className="db-lux-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("gallery/activities-para-hero.webp")} alt={t("paraglidingAlt")} />
        <div className="db-lux-hero-in wrap">
          <p className="db-lux-kicker">{t("heroKicker")}</p>
          <h1>{t("heroTitle")}</h1>
          <p>{t("heroText")}</p>
          <span className="db-lux-badge">★ 5,0 · 129 {t("reviews")}</span>
        </div>
      </header>
      <main className="wrap">
        <section className="db-lux-split">
          <Reveal>
            <div>
              <p className="db-lux-kicker db-lux-kicker--terra">{t("expKicker")}</p>
              <h2>{t("expTitle")}</h2>
              <div className="db-lux-rule" />
              <p className="db-lux-lead">{t("expText1")}</p>
              <p className="db-lux-lead">{t("expText2")}</p>
            </div>
          </Reveal>
          <Reveal>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="db-lux-arch" src={mediaUrl("gallery/activities-para-tandem.webp")} alt={t("paraglidingAlt")} loading="lazy" />
          </Reveal>
        </section>
        <section className="db-lux-cards">
          {highlights.map((h) => (
            <Reveal key={h.title}>
              <article className="db-lux-card">
                <div className="db-lux-icon" aria-hidden>{h.icon}</div>
                <h3>{h.title}</h3>
                <p>{h.text}</p>
              </article>
            </Reveal>
          ))}
        </section>
        <p className="db-lux-kicker db-lux-kicker--terra">{t("galleryKicker")}</p>
        <h2 className="db-lux-h2">{t("galleryTitle")}</h2>
        <section className="db-lux-bento">
          {gallery.map((g, i) => (
            <figure key={g} className={i === 0 ? "db-lux-b1" : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(`gallery/${g}.webp`)} alt={g.includes("agafay") ? t("agafayAlt") : t("paraglidingAlt")} loading="lazy" />
            </figure>
          ))}
        </section>
        <section className="db-lux-cta">
          <p className="db-lux-kicker">{t("ctaKicker")}</p>
          <h2>{t("ctaTitle")}</h2>
          <p>{t("ctaText")}</p>
          <div className="db-lux-btns">
            <a className="db-lux-btn db-lux-btn--wa" href={wa} target="_blank" rel="noreferrer">💬 {t("bookWhatsApp")}</a>
            <Link className="db-lux-btn db-lux-btn--ghost" href="/contact">{t("contactUs")}</Link>
          </div>
        </section>
        <section className="pb-24">
          <Reveal>
            <article className="db-act-card db-act-card--flip">
              <div className="db-act-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl("gallery/activities-agafay.webp")} alt={t("agafayAlt")} loading="lazy" />
              </div>
              <div className="db-act-body">
                <p className="db-act-kicker">{t("agafayKicker")}</p>
                <h2>{t("agafayTitle")}</h2>
                <p>{t("agafayText")}</p>
                <table className="db-act-table"><tbody>
                  {agafayRows.map((r) => (
                    <tr key={r.name + r.detail}><td>{r.name}</td><td>{r.detail}</td><td className="db-act-amount">{r.price}</td></tr>
                  ))}
                </tbody></table>
                <h3 className="db-act-sub">{t("packsTitle")}</h3>
                <table className="db-act-table"><tbody>
                  {packs.map((r) => (
                    <tr key={r.name}><td><strong>{r.name}</strong></td><td>{r.detail}</td><td className="db-act-amount">{r.price}</td></tr>
                  ))}
                </tbody></table>
                <p className="db-act-note">{t("mealsNote")}</p>
                <div className="db-act-foot"><span />
                  <a className="db-btn db-btn--gold" href={wa} target="_blank" rel="noreferrer">{t("bookWhatsApp")}</a>
                </div>
              </div>
            </article>
          </Reveal>
          <p className="db-act-disclaimer">{t("disclaimer")}</p>
        </section>
      </main>
    </div>
  );
}
