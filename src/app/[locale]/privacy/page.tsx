import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "privacy" });
  return pageMetadata({ locale, path: "/privacy", title: t("title"), description: t("description") });
}

export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  const sections = t.raw("sections") as { h: string; p: string }[];

  return (
    <main className="wrap max-w-3xl pb-16 pt-36">
      <h1 className="text-display-l">{t("title")}</h1>
      <p className="mt-3 text-small uppercase tracking-[0.18em] opacity-70">{t("updated")}</p>
      <p className="mt-8 text-lead">{t("intro")}</p>
      <div className="mt-12 grid gap-10">
        {sections.map((section) => (
          <section key={section.h}>
            <h2 className="text-display-s">{section.h}</h2>
            <p className="mt-3 leading-relaxed">{section.p}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
