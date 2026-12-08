import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { RiadDescent, type DescentStage } from "@/components/site/RiadDescent";
import { Reveal } from "@/components/site/Reveal";
import { SectionHead } from "@/components/site/SectionHead";
import { ServiceIcon } from "@/components/site/ServiceIcon";
import { getGallery } from "@/lib/gallery";
import { getSettings, houseRules } from "@/lib/settings";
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
  const [t, gallery, settings] = await Promise.all([getTranslations("riad"), getGallery(locale), getSettings()]);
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
  const spacesRaw = t.raw("spaces") as { category: string; title: string; text: string }[];
  const spaces = spacesRaw.map((s) => {
    const photo = gallery.find((g) => g.category === s.category && g.src && !used.has(g.src));
    if (photo) used.add(photo.src);
    return { ...s, src: photo?.src ?? "", alt: photo?.alt || s.title };
  });
  const rules = houseRules(settings, locale);
  const address = locale === "en" ? settings.addressEn || settings.addressFr : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr;
  const location = locale === "en" ? settings.locationEn || settings.locationFr : locale === "es" ? settings.locationEs || settings.locationFr : settings.locationFr;
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, Marrakech`)}`;
  return (
    <>
      <section className="wrap pb-10 pt-36">
        <h1 className="text-display-l">{t("title")}</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink/75">{t("lead")}</p>
      </section>
      <RiadDescent stages={stages} />

      <section className="wrap py-24">
        <SectionHead kicker={t("spacesKicker")} title={t("spacesTitle")} />
        <div className="mt-12 grid gap-8 sm:grid-cols-2">
          {spaces.map((s, i) => (
            <Reveal key={s.category} delay={(i % 2) * 100}>
              {s.src && <Image src={s.src} alt={s.alt} width={828} height={620} sizes="(min-width: 640px) 50vw, 100vw" className="db-arch" />}
              <h3 className="mt-5 text-display-s">{s.title}</h3>
              <p className="mt-2 max-w-md text-ink/75">{s.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {settings.services.length > 0 && (
        <section className="wrap pb-24">
          <SectionHead kicker={t("servicesKicker")} title={t("servicesTitle")} />
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {settings.services.map((service, i) => (
              <Reveal key={`${service.icon}-${i}`} delay={(i % 4) * 80}>
                <div className="db-service">
                  <ServiceIcon name={service.icon} />
                  <p>{locale === "en" ? service.en || service.fr : locale === "es" ? service.es || service.fr : service.fr || service.en}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section className="wrap grid gap-12 pb-24 md:grid-cols-2">
        <Reveal>
          <SectionHead kicker={t("locationKicker")} title={t("locationTitle")} />
          <p className="mt-6 text-lg font-semibold">{address}</p>
          {location && (
            <ul className="db-know mt-3">
              {location
                .split(/[·•\n]/)
                .map((s) => s.trim())
                .filter(Boolean)
                .map((s) => (
                  <li key={s}>
                    <span>{s}</span>
                  </li>
                ))}
            </ul>
          )}
          <p className="mt-6">
            <a href={mapHref} target="_blank" rel="noreferrer" className="db-btn db-btn--main">
              {t("seeMap")}
            </a>
          </p>
        </Reveal>
        <Reveal delay={120}>
          <SectionHead kicker={t("knowKicker")} title={t("knowTitle")} />
          <ul className="db-know mt-6">
            <li>
              <span>{t("checkIn")}</span>
              <strong>{settings.checkInTime}</strong>
            </li>
            <li>
              <span>{t("checkOut")}</span>
              <strong>{settings.checkOutTime}</strong>
            </li>
            {rules.map((r) => (
              <li key={r}>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>
      <section data-theme="dark" className="bg-ground text-ink">
        <div className="wrap py-20 text-center">
          <h2 className="text-display-m">{t("closingTitle")}</h2>
          <p className="mx-auto mt-4 max-w-xl text-ink/80">{t("closingLead")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/rooms" className="bg-gold-500 px-6 py-3 font-semibold text-green-950">{t("closingCta")}</Link>
            <Link href="/rooms" className="border border-ink/40 px-6 py-3 font-semibold">{t("closingRooms")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
