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

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings] = await Promise.all([getTranslations("contact"), getSettings()]);
  const address = locale === "en" ? settings.addressEn : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr;
  return (
    <section className="wrap pb-16 pt-36">
      <h1 className="text-display-l">{t("title")}</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink/75">{t("lead")}</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-8">
          <div>
            <h2 className="text-eyebrow text-rose">{t("addressLabel")}</h2>
            <p className="mt-2 text-display-s">{address}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block font-semibold text-green-700 underline"
            >
              {t("mapLink")}
            </a>
          </div>
          <div>
            <h2 className="text-eyebrow text-rose">{t("emailLabel")}</h2>
            <a href={`mailto:${settings.email}`} className="mt-2 inline-block text-display-s underline">
              {settings.email}
            </a>
          </div>
          {(settings.phone || settings.whatsapp) && (
            <div>
              <h2 className="text-eyebrow text-rose">{t("phoneLabel")}</h2>
              <p className="mt-2 text-display-s">{settings.phone || settings.whatsapp}</p>
            </div>
          )}
          {(locale === "en" ? settings.locationEn : locale === "es" ? settings.locationEs || settings.locationFr : settings.locationFr) && (
            <div>
              <h2 className="text-eyebrow text-rose">{t("nearbyLabel")}</h2>
              <ul className="mt-2 grid gap-2 text-lg">
                {(locale === "en" ? settings.locationEn : locale === "es" ? settings.locationEs || settings.locationFr : settings.locationFr)
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line) => (
                    <li key={line}>{line}</li>
                  ))}
              </ul>
            </div>
          )}
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
