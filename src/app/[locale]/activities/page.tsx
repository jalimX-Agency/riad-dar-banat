import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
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

export default async function ActivitiesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings] = await Promise.all([getTranslations("activities"), getSettings()]);
  const wa = settings.whatsapp ? `https://wa.me/${settings.whatsapp}` : "/contact";
  const agafayRows = t.raw("agafayRows") as Row[];
  const packs = t.raw("packs") as Row[];
  return (
    <>
      <section className="wrap pb-10 pt-40">
        <p className="db-story2-kicker">{t("kicker")}</p>
        <h1 className="db-story2-title">{t("title")}</h1>
        <p className="db-story2-lead">{t("lead")}</p>
      </section>

      <section className="wrap pb-20">
        <Reveal>
          <article className="db-act-card">
            <div className="db-act-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl("gallery/activities-paragliding.webp")} alt={t("paraglidingAlt")} loading="lazy" />
              <span className="db-act-badge">★ 5,0 · 129 {t("reviews")}</span>
            </div>
            <div className="db-act-body">
              <p className="db-act-kicker">{t("paraglidingKicker")}</p>
              <h2>{t("paraglidingTitle")}</h2>
              <p>{t("paraglidingText")}</p>
              <ul className="db-act-points">
                {(t.raw("paraglidingPoints") as string[]).map((p) => <li key={p}>{p}</li>)}
              </ul>
              <div className="db-act-foot">
                <strong className="db-act-price">{t("paraglidingPrice")}</strong>
                <a className="db-btn db-btn--gold" href={wa} target="_blank" rel="noreferrer">{t("bookWhatsApp")}</a>
              </div>
            </div>
          </article>
        </Reveal>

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
              <table className="db-act-table">
                <tbody>
                  {agafayRows.map((r) => (
                    <tr key={r.name + r.detail}><td>{r.name}</td><td>{r.detail}</td><td className="db-act-amount">{r.price}</td></tr>
                  ))}
                </tbody>
              </table>
              <h3 className="db-act-sub">{t("packsTitle")}</h3>
              <table className="db-act-table">
                <tbody>
                  {packs.map((r) => (
                    <tr key={r.name}><td><strong>{r.name}</strong></td><td>{r.detail}</td><td className="db-act-amount">{r.price}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="db-act-note">{t("mealsNote")}</p>
              <div className="db-act-foot">
                <span />
                <a className="db-btn db-btn--gold" href={wa} target="_blank" rel="noreferrer">{t("bookWhatsApp")}</a>
              </div>
            </div>
          </article>
        </Reveal>
        <p className="db-act-disclaimer">{t("disclaimer")}</p>
      </section>
    </>
  );
}
