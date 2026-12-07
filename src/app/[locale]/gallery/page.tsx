import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { GalleryBrowser, type GalleryGroup } from "@/components/site/GalleryBrowser";
import { getGallery } from "@/lib/gallery";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "gallery" });
  return pageMetadata({ locale, path: "/gallery", title: t("title"), description: t("description") });
}

// Public gallery categories, in house order. Internal sets (strip,
// pictures, medina) stay out of the public gallery page.
const CATEGORIES: { id: string; labelKey: string }[] = [
  { id: "terrasse", labelKey: "galleryCatTerrasse" },
  { id: "patio", labelKey: "galleryCatPatio" },
  { id: "hammam", labelKey: "galleryCatHammam" },
  { id: "salons", labelKey: "galleryCatSalons" },
  { id: "petit-dejeuner", labelKey: "galleryCatPetitDejeuner" },
  { id: "cuisine", labelKey: "galleryCatCuisine" },
  { id: "entree", labelKey: "galleryCatEntree" },
  { id: "details", labelKey: "galleryCatDetails" },
  { id: "vie-du-riad", labelKey: "galleryCatVieDuRiad" },
];

export default async function GalleryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, home, gallery] = await Promise.all([getTranslations("gallery"), getTranslations("home"), getGallery(locale)]);
  const groups: GalleryGroup[] = CATEGORIES.flatMap((c) => {
    const photos = gallery.filter((g) => g.category === c.id && g.src).map((g) => ({ src: g.src as string, alt: g.alt }));
    return photos.length > 0 ? [{ id: c.id, label: home(c.labelKey), photos }] : [];
  });
  return (
    <section className="wrap pb-24 pt-36">
      <h1 className="text-display-l">{t("title")}</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink/75">{t("lead")}</p>
      <div className="mt-10">
        <GalleryBrowser
          groups={groups}
          labels={{ all: home("galleryAll"), close: home("galleryClose"), back: home("galleryBack") }}
        />
      </div>
    </section>
  );
}
