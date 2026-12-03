import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactForm } from "@/components/site/ContactForm";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMetadata({ locale, path: "/contact", title: t("title"), description: t("description") });
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  return (
    <section className="wrap pb-16 pt-36">
      <h1 className="text-display-l">{t("title")}</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink/75">{t("lead")}</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-8">
          <div>
            <h2 className="text-eyebrow text-rose">{t("addressLabel")}</h2>
            <p className="mt-2 text-display-s">{t("address")}</p>
            <a
              href="https://www.google.com/maps/search/?api=1&query=M%C3%A9dina+Marrakech"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block font-semibold text-green-700 underline"
            >
              {t("mapLink")}
            </a>
          </div>
          <div>
            <h2 className="text-eyebrow text-rose">{t("emailLabel")}</h2>
            <a href={`mailto:${t("email")}`} className="mt-2 inline-block text-display-s underline">
              {t("email")}
            </a>
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
