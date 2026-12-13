import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BookingFlow } from "@/components/site/BookingFlow";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { GuestReviews } from "@/components/site/GuestReviews";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [t, settings] = await Promise.all([getTranslations({ locale, namespace: "book" }), getSettings()]);
  return pageMetadata({ locale, path: "/book", title: t("title"), description: t("description", { pct: Math.round(settings.depositRate * 100) }) });
}

// The page stays a static shell; availability is queried only once dates are submitted.
export default async function BookPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  return (
    <section className="wrap pb-24 pt-36">
      <div>
        <Suspense>
          <BookingFlow
            houseWhatsapp={settings.whatsapp || settings.phone}
            terms={{ depositPct: Math.round(settings.depositRate * 100), checkInTime: settings.checkInTime, checkOutTime: settings.checkOutTime }}
          />
        </Suspense>
      </div>
      <GuestReviews settings={settings} locale={locale} className="mt-24" />
    </section>
  );
}
