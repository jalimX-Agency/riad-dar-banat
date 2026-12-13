import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LineIcon } from "@/components/site/LineIcon";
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

type Highlight = { icon: string; title: string; text: string };
type Overview = { img: string; title: string; text: string; dur: string; wa: string };
type ACard = { img: string; title: string; text: string; meta: string; price: string };
type Pack = { img: string; title: string; text: string; price: string };

export default async function ActivitiesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings] = await Promise.all([getTranslations("activities"), getSettings()]);
  const waLink = (text: string) =>
    settings.whatsapp ? `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}` : "/contact";
  const wa = waLink(t("waText"));
  const waAgafay = waLink(t("agafayWa"));
  const overview = t.raw("overview") as Overview[];
  const highlights = t.raw("highlights") as Highlight[];
  const paraPoints = t.raw("paraPoints") as string[];
  const agafayCards = t.raw("agafayCards") as ACard[];
  const packCards = t.raw("packCards") as Pack[];
  const gallery = ["activities-para-hero", "activities-para-sunset", "activities-para-selfie", "activities-agafay-quad", "activities-agafay-dinner"];
  return (
    <div className="db-lux">
      <header className="db-lux-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("gallery/activities-para-sunset.webp")} alt={t("paraglidingAlt")} />
        <div className="db-lux-hero-in wrap">
          <p className="db-lux-kicker">{t("heroKicker")}</p>
          <h1>{t("heroTitle2")}</h1>
          <p>{t("heroText2")}</p>
        </div>
      </header>
      <p className="db-lux-intro">{t("intro")}</p>
      <main className="wrap">
        <section className="db-lux-grid">
          {overview.map((o) => (
            <Reveal key={o.title}>
              <article className="db-lux-oc">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(`gallery/${o.img}.webp`)} alt={o.title} loading="lazy" />
                <div className="db-lux-oc-in">
                  <h3>{o.title}</h3>
                  <p>{o.text}</p>
                  <span className="db-lux-dur">{o.dur}</span>
                  <br />
                  <a className="db-lux-btn db-lux-btn--wa" style={{ display: "inline-block", marginTop: 16 }} href={waLink(o.wa)} target="_blank" rel="noreferrer">{t("bookWhatsApp")}</a>
                </div>
              </article>
            </Reveal>
          ))}
        </section>

        <section className="db-lux-split">
          <Reveal>
            <div>
              <p className="db-lux-kicker db-lux-kicker--terra">Moussa Paragliding Marrakech</p>
              <h2>{t("expTitle")}</h2>
              <div className="db-lux-rule" />
              <p className="db-lux-lead">{t("expText1")}</p>
              <ul className="db-lux-points">
                {paraPoints.map((p) => <li key={p}>{p}</li>)}
              </ul>
              <p className="db-lux-lead"><strong>{t("ctaTitle")}</strong> · ★ 5,0 · 129 {t("reviews")}</p>
              <div className="db-lux-btns" style={{ justifyContent: "flex-start" }}>
                <a className="db-lux-btn db-lux-btn--wa" href={wa} target="_blank" rel="noreferrer">{t("bookWhatsApp")}</a>
                <Link className="db-lux-btn" style={{ border: "2px solid #46523a", color: "#46523a" }} href="/contact">{t("contactUs")}</Link>
              </div>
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
                <div className="db-lux-icon" aria-hidden><LineIcon name={h.icon} /></div>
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

        <section className="pb-10">
          <p className="db-lux-kicker db-lux-kicker--terra">{t("agafayKicker")}</p>
          <h2 className="db-lux-h2">{t("agafayTitle2")}</h2>
          <div className="db-lux-rule" />
          <p className="db-lux-lead" style={{ maxWidth: 720 }}>{t("agafayLead")}</p>
          <div className="db-lux-agrid">
            {agafayCards.map((c) => (
              <Reveal key={c.title}>
                <article className="db-lux-acard">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(`gallery/${c.img}.webp`)} alt={c.title} loading="lazy" />
                  <div className="db-lux-acard-in">
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                    <div className="db-lux-meta"><LineIcon name="clock" size={16} /> {c.meta}</div>
                    <div className="db-lux-foot">
                      <div><span className="db-lux-from">{t("startingAt")}</span><span className="db-lux-amt">{c.price}</span></div>
                      <Link className="db-lux-btn db-lux-btn--gold" style={{ padding: "12px 20px" }} href="/contact">{t("contactUs")}</Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>

          <p className="db-lux-kicker db-lux-kicker--terra">{t("packsKicker")}</p>
          <h2 className="db-lux-h2">{t("packsTitle2")}</h2>
          <div className="db-lux-packs">
            {packCards.map((p) => (
              <Reveal key={p.title}>
                <article className="db-lux-pack">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl(`gallery/${p.img}.webp`)} alt={p.title} loading="lazy" />
                  <div className="db-lux-pack-in">
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                    <div className="db-lux-foot">
                      <div><span className="db-lux-from">{t("startingAt")}</span><span className="db-lux-amt">{p.price}</span></div>
                      <Link className="db-lux-btn db-lux-btn--gold" style={{ padding: "12px 20px" }} href="/contact">{t("contactUs")}</Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
          <p className="db-lux-note">{t("disclaimer")}</p>
          <div style={{ textAlign: "center", padding: "28px 0 8px" }}>
            <a className="db-lux-btn db-lux-btn--wa" style={{ padding: "16px 34px" }} href={waAgafay} target="_blank" rel="noreferrer">{t("desertCta")}</a>
          </div>
        </section>

        <section className="db-lux-cta2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl("gallery/activities-agafay-camel.webp")} alt={t("agafayAlt")} loading="lazy" />
          <div className="db-lux-cta2-frame" />
          <div className="db-lux-cta2-in">
            <p className="db-lux-kicker">{t("ctaKicker")}</p>
            <h2>{t("closingTitle")}</h2>
            <div className="db-lux-rule" style={{ margin: "0 auto 20px" }} />
            <p>{t("closingText")}</p>
            <div className="db-lux-btns">
              <a className="db-lux-btn db-lux-btn--wa" href={wa} target="_blank" rel="noreferrer">{t("bookWhatsApp")}</a>
              <Link className="db-lux-btn db-lux-btn--ghost" href="/contact">{t("contactUs")}</Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
