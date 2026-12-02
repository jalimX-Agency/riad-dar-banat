import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "riad" }))("title") };
}

// TODO: the pinned descent, terrace to courtyard (design-system/project/README.md, Motion 2)
export default async function RiadPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("riad");
  return (
    <section className="wrap py-24">
      <h1 className="text-display-l">{t("title")}</h1>
    </section>
  );
}
