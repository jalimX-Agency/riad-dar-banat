import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactForm } from "@/components/site/ContactForm";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { getGallery } from "@/lib/gallery";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMetadata({ locale, path: "/contact", title: t("title"), description: t("description") });
}

const digits = (n: string) => n.replace(/[^0-9]/g, "");

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings, gallery] = await Promise.all([getTranslations("contact"), getSettings(), getGallery(locale)]);
  const address = locale === "en" ? settings.addressEn : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr;
  const nearby = (locale === "en" ? settings.locationEn : locale === "es" ? settings.locationEs || settings.locationFr : settings.locationFr)
    .split("\n").map((l) => l.trim()).filter(Boolean);
  const phones = [settings.phone, settings.phone2].filter(Boolean);
  const strip = ["gallery/patio-01.webp", "gallery/terrasse-01.webp", "gallery/hammam-01.webp"]
    .map((k) => gallery.find((g) => g.key === k))
    .filter(Boolean);
  return (
    <section className="wrap db-contact2">
      <p className="db-kicker">{t("phonesTitle")}</p>
      <h1 className="db-contact2-title">{t("title")}</h1>
      <p className="db-contact2-lead">{t("lead")}</p>

      <div className="db-contact2-phones">
        {phones.map((p) => (
          <article key={p} className="db-contact2-card">
            <p className="db-contact2-cardlabel">{t("phoneLabel")}</p>
            <a className="db-contact2-num" href={`tel:+${digits(p)}`} dir="ltr">{p}</a>
            <div className="db-contact2-actions">
              <a className="db-btn db-btn--main" href={`tel:+${digits(p)}`}>{t("callLabel")}</a>
              <a className="db-contact2-wa" href={`https://wa.me/${digits(p)}`} target="_blank" rel="noreferrer">{t("whatsappLabel")}</a>
            </div>
          </article>
        ))}
        <article className="db-contact2-card db-contact2-card--mail">
          <p className="db-contact2-cardlabel">{t("emailLabel")}</p>
          <a className="db-contact2-mail" href={`mailto:${settings.email}`}>{settings.email}</a>
          <p className="db-contact2-mailnote">{t("sentLead")}</p>
        </article>
      </div>

      <div className="db-contact2-grid">
        <div className="db-contact2-info">
          <div>
            <h2 className="db-kicker">{t("addressLabel")}</h2>
            <p className="db-contact2-address">{address}</p>
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className="db-btn db-btn--main mt-4 inline-flex">
              {t("mapLink")}
            </a>
          </div>
          {nearby.length > 0 && (
            <div>
              <h2 className="db-kicker">{t("nearbyLabel")}</h2>
              <ul className="db-contact2-nearby">
                {nearby.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </div>
          )}
        </div>
        <div>
          <h2 className="db-contact2-writetitle">{t("writeTitle")}</h2>
          <ContactForm />
        </div>
      </div>

      {strip.length > 0 && (
        <div className="db-contact2-strip">
          {strip.map((g) => g && (
            <figure key={g.id} className="db-rest-frame">
              <Image src={g.src} alt={g.alt} width={640} height={480} sizes="(max-width: 760px) 100vw, 380px" />
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
