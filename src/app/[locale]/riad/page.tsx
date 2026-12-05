import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { RiadDescent, type DescentStage } from "@/components/site/RiadDescent";
import { getGallery } from "@/lib/gallery";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "riad" });
  return pageMetadata({ locale, path: "/riad", title: t("title"), description: t("description") });
}

// The descent goes terrace → rooms level → courtyard; photos come from the
// gallery (admin-managed), one category per stage.
const STAGE_CATEGORIES = [["terrasse"], ["salons", "patio"], ["patio", "hammam"]];

export default async function RiadPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, gallery] = await Promise.all([getTranslations("riad"), getGallery(locale)]);
  const stagesRaw = t.raw("stages") as { label: string; title: string; text: string }[];
  const used = new Set<string>();
  const stages: DescentStage[] = stagesRaw.map((s, i) => {
    const cats = STAGE_CATEGORIES[i] ?? [];
    const photo =
      cats.map((c) => gallery.find((g) => g.category === c && g.src && !used.has(g.src))).find(Boolean) ??
      gallery.find((g) => g.src && !used.has(g.src)) ??
      gallery[i];
    if (photo) used.add(photo.src);
    return { ...s, src: photo?.src ?? "", alt: photo?.alt || s.title };
  });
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
