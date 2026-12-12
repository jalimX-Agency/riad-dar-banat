import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactForm } from "@/components/site/ContactForm";
import { getGallery } from "@/lib/gallery";
import { photoPicker } from "@/lib/gallery-pick";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { faqJsonLd, getFaq } from "@/lib/faq";
import { JsonLd } from "@/components/site/JsonLd";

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
  const [t, settings, gallery, faq, tFaq] = await Promise.all([getTranslations("contact"), getSettings(), getGallery(locale), getFaq(locale), getTranslations("faq")]);
  const address = locale === "en" ? settings.addressEn : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr;
  const nearby = (locale === "en" ? settings.locationEn : locale === "es" ? settings.locationEs || settings.locationFr : settings.locationFr)
    .split("\n").map((l) => l.trim()).filter(Boolean);
  const phones = [settings.phone, settings.phone2].filter(Boolean);
  const door = photoPicker(gallery)(["entree-02", "entree-01"], ["entree"]);
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, Marrakech`)}`;

  return (
    <>
      <section className="wrap ct-head">
        <div>
          <h1 className="text-display-l">{t("title")}</h1>
          <p className="st-lead">{t("lead")}</p>
          {settings.bookingUrl && (
            <p className="mt-6">
              <a className="db-btn db-btn--text" href={settings.bookingUrl} target="_blank" rel="noreferrer">{t("bookingLabel")}</a>
            </p>
          )}
        </div>
        {door && (
          <figure className="ct-door">
            <Image src={door.src} alt={door.alt} fill sizes="(min-width: 900px) 360px, 70vw" className="db-arch" priority />
          </figure>
        )}
      </section>

      <section className="wrap ct-cols">
        <div className="ct-reach">
          <h2 className="text-display-s">{t("phonesTitle")}</h2>
          <ul className="ct-lines">
            {phones.map((p) => (
              <li key={p}>
                <a className="ct-num" href={`tel:+${digits(p)}`} dir="ltr">{p}</a>
                <span className="ct-actions">
                  <a className="db-btn db-btn--line" href={`tel:+${digits(p)}`}>{t("callLabel")}</a>
                  <a className="db-btn db-btn--line" href={`https://wa.me/${digits(p)}`} target="_blank" rel="noreferrer">{t("whatsappLabel")}</a>
                </span>
              </li>
            ))}
            {settings.email && (
              <li>
                <a className="ct-mail" href={`mailto:${settings.email}`}>{settings.email}</a>
              </li>
            )}
          </ul>

          <h2 className="text-display-s mt-16">{t("addressLabel")}</h2>
          <p className="mt-4 text-lg font-semibold">{address}</p>
          {nearby.length > 0 && (
            <>
              <h3 className="sr-only">{t("nearbyLabel")}</h3>
              <ul className="dd-facts mt-4">
                {nearby.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </>
          )}
          <p className="mt-8">
            <a href={mapHref} target="_blank" rel="noreferrer" className="db-btn db-btn--line">{t("mapLink")}</a>
          </p>
        </div>
        <div className="ct-form">
          <ContactForm />
        </div>
      </section>

      {faq.length > 0 && (
        <section className="wrap ct-faq" aria-labelledby="ct-faq-title">
          <JsonLd data={faqJsonLd(faq, locale)} />
          <h2 id="ct-faq-title" className="text-display-m">{tFaq("title")}</h2>
          <dl className="ct-faq-list">
            {faq.map((f) => (
              <div key={f.q} className="ct-faq-item">
                <dt>{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}
