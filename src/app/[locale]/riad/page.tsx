import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { RiadDescent, type DescentStage } from "@/components/site/RiadDescent";
import { mediaUrl } from "@/lib/media";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "riad" });
  return pageMetadata({ locale, path: "/riad", title: t("title"), description: t("description"), imageKey: "gallery/terrace-01.webp" });
}

const STAGE_PHOTOS = ["gallery/terrace-01.webp", "rooms/rosette/01.webp", "gallery/courtyard-02.webp"];

export default async function RiadPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("riad");
  const stagesRaw = t.raw("stages") as { label: string; title: string; text: string }[];
  const stages: DescentStage[] = stagesRaw.map((s, i) => ({ ...s, src: mediaUrl(STAGE_PHOTOS[i]), alt: s.title }));
  return (
    <>
      <section className="wrap pb-10 pt-36">
        <h1 className="text-display-l">{t("title")}</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink/75">{t("lead")}</p>
      </section>
      <RiadDescent stages={stages} />
      <section data-theme="dark" className="bg-ground text-ink">
        <div className="wrap py-20 text-center">
          <h2 className="text-display-m">{t("closingTitle")}</h2>
          <p className="mx-auto mt-4 max-w-xl text-ink/80">{t("closingLead")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/book" className="bg-gold-500 px-6 py-3 font-semibold text-green-950">{t("closingCta")}</Link>
            <Link href="/rooms" className="border border-ink/40 px-6 py-3 font-semibold">{t("closingRooms")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
