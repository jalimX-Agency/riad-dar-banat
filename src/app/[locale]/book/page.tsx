import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookingFlow } from "@/components/site/BookingFlow";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "book" });
  return pageMetadata({ locale, path: "/book", title: t("title"), description: t("description") });
}

// The page stays a static shell; availability is queried only once dates are submitted.
export default async function BookPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("book");
  const settings = await getSettings();
  return (
    <section className="wrap pb-24 pt-36">
      <h1 className="text-display-l">{t("title")}</h1>
      <p className="mt-6 max-w-[60ch] text-lead text-ink-muted">{t("lead")}</p>
      <div className="mt-10">
        <Suspense>
          <BookingFlow houseWhatsapp={settings.whatsapp || settings.phone} />
        </Suspense>
      </div>
    </section>
  );
}
