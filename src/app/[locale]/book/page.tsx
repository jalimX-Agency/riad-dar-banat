import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "book" }))("title") };
}

// TODO: booking flow, not decided yet (README, Open decisions). Query the database only once dates are submitted.
export default async function BookPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("book");
  return (
    <section data-theme="dark" className="py-24">
      <div className="wrap">
        <h1 className="text-display-l">{t("title")}</h1>
      </div>
    </section>
  );
}
