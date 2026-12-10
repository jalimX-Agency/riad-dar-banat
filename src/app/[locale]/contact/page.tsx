import { Sparkle } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactForm } from "@/components/site/ContactForm";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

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
  const [t, settings] = await Promise.all([getTranslations("contact"), getSettings()]);
  const address = locale === "en" ? settings.addressEn : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr;
  const nearby = (locale === "en" ? settings.locationEn : locale === "es" ? settings.locationEs || settings.locationFr : settings.locationFr)
    .split("\n").map((l) => l.trim()).filter(Boolean);
  const phones = [settings.phone, settings.phone2].filter(Boolean);
  return (
    <section className="db-contact3">
      <div className="wrap db-contact3-inner">
        <div className="db-contact3-badge" aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <defs><path id="db-badge-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
            <text><textPath href="#db-badge-circle">RIAD DAR BANAT · MARRAKECH · MÉDINA · </textPath></text>
          </svg>
          <span className="db-contact3-badge-star" aria-hidden="true">
            <Sparkle />
          </span>
        </div>
        <p className="db-kicker">{t("phonesTitle")}</p>
        <h1 className="db-contact3-title">{t("title")}</h1>
        <p className="db-contact3-lead">{t("lead")}</p>
        {settings.bookingUrl && (
          <p className="db-contact3-booking">
            <a href={settings.bookingUrl} target="_blank" rel="noreferrer">{t("bookingLabel")} ↗</a>
          </p>
        )}

        <div className="db-contact3-cols">
        <div className="db-contact3-left">
        <div className="db-contact3-numbers">
          {phones.map((p, i) => (
            <div key={p} className="db-contact3-row">
              <span className="db-contact3-index" dir="ltr">{`0${i + 1}`}</span>
              <a className="db-contact3-num" href={`tel:+${digits(p)}`} dir="ltr">{p}</a>
              <span className="db-contact3-rowactions">
                <a className="db-contact3-pill" href={`tel:+${digits(p)}`}>{t("callLabel")}</a>
                <a className="db-contact3-pill db-contact3-pill--wa" href={`https://wa.me/${digits(p)}`} target="_blank" rel="noreferrer">{t("whatsappLabel")}</a>
              </span>
            </div>
          ))}
          <div className="db-contact3-row">
            <span className="db-contact3-index" dir="ltr">@</span>
            <a className="db-contact3-mail" href={`mailto:${settings.email}`}>{settings.email}</a>
          </div>
        </div>

          <div className="db-contact3-info">
            <div>
              <h2 className="db-kicker">{t("addressLabel")}</h2>
              <p className="db-contact3-address">{address}</p>
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" className="db-contact3-pill mt-4 inline-flex">
                {t("mapLink")}
              </a>
            </div>
            {nearby.length > 0 && (
              <div>
                <h2 className="db-kicker">{t("nearbyLabel")}</h2>
                <ul className="db-contact3-nearby">
                  {nearby.map((line) => <li key={line}>{line}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
          <div className="db-contact3-form">
            <h2 className="db-contact3-writetitle">{t("writeTitle")}</h2>
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
