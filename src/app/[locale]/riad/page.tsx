import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { DayClock } from "@/components/site/DayClock";
import { Reveal } from "@/components/site/Reveal";
import { ServiceIcon } from "@/components/site/ServiceIcon";
import { getGallery } from "@/lib/gallery";
import { getSettings, houseRules } from "@/lib/settings";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "riad" });
  return pageMetadata({
    locale,
    path: "/riad",
    title: t("title"),
    description: t("description"),
  });
}

/**
 * "A day at Dar Banat": the house told hour by hour, from the morning terrace
 * to the courtyard at night. The ground darkens with the day (plaster, then
 * deeper plaster, then the green of the night). Photos come from the
 * admin gallery: preferred files first, then the category.
 */
type Tone = "day" | "dusk" | "night";
const MOMENTS: {
  id: string;
  files: string[];
  cats: string[];
  services: string[];
  tone: Tone;
  link?: "restaurant";
}[] = [
  {
    id: "matin",
    files: ["strip-03", "restaurant-breakfast"],
    cats: ["terrasse"],
    services: ["breakfast"],
    tone: "day",
  },
  {
    id: "medina",
    files: ["entree-01"],
    cats: ["entree"],
    services: ["excursions", "shuttle", "luggage"],
    tone: "day",
  },
  {
    id: "chambre",
    files: ["salons-01"],
    cats: ["salons"],
    services: ["climate", "wifi", "room-service", "housekeeping"],
    tone: "day",
  },
  {
    id: "hammam",
    files: ["strip-04"],
    cats: ["hammam"],
    services: ["massage"],
    tone: "day",
  },
  {
    id: "the",
    files: ["strip-02", "restaurant-tea"],
    cats: ["patio"],
    services: ["pool"],
    tone: "dusk",
  },
  {
    id: "coucher",
    files: ["strip-01"],
    cats: ["terrasse"],
    services: ["jacuzzi", "terrace"],
    tone: "dusk",
  },
  {
    id: "diner",
    files: ["restaurant-tagine"],
    cats: ["restaurant", "cuisine"],
    services: ["restaurant"],
    tone: "night",
    link: "restaurant",
  },
  {
    id: "nuit",
    files: ["strip-06", "terrasse-13"],
    cats: ["terrasse", "patio"],
    services: ["reception"],
    tone: "night",
  },
];

export default async function RiadPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, gallery, settings] = await Promise.all([
    getTranslations("riad"),
    getGallery(locale),
    getSettings(),
  ]);
  const texts = t.raw("moments") as {
    time: string;
    title: string;
    text: string;
  }[];

  const used = new Set<string>();
  const pick = (files: string[], cats: string[]) => {
    const photo =
      files
        .map((f) =>
          gallery.find(
            (g) => g.src && !used.has(g.src) && g.src.includes(`/${f}.`),
          ),
        )
        .find(Boolean) ??
      cats
        .map((c) =>
          gallery.find((g) => g.category === c && g.src && !used.has(g.src)),
        )
        .find(Boolean) ??
      gallery.find((g) => g.src && !used.has(g.src));
    if (photo) used.add(photo.src);
    return photo;
  };
  const serviceLabel = (s: { fr: string; en: string; es?: string }) =>
    locale === "en"
      ? s.en || s.fr
      : locale === "es"
        ? s.es || s.fr
        : s.fr || s.en;

  const moments = MOMENTS.map((m, i) => {
    const copy = texts[i] ?? { time: "", title: "", text: "" };
    const photo = pick(m.files, m.cats);
    return {
      ...m,
      time: copy.time || settings.checkInTime,
      title: copy.title,
      text: copy.text.replace("{time}", settings.checkInTime),
      src: photo?.src ?? "",
      alt: photo?.alt || copy.title,
      services: m.services
        .map((icon) => settings.services.find((s) => s.icon === icon))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    };
  });

  const rules = houseRules(settings, locale);
  const address =
    locale === "en"
      ? settings.addressEn || settings.addressFr
      : locale === "es"
        ? settings.addressEs || settings.addressFr
        : settings.addressFr;
  const location =
    locale === "en"
      ? settings.locationEn || settings.locationFr
      : locale === "es"
        ? settings.locationEs || settings.locationFr
        : settings.locationFr;
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, Marrakech`)}`;

  return (
    <>
      <section className="wrap pb-12 pt-36">
        <h1 className="text-display-l">{t("heading")}</h1>
        <p className="mt-4 max-w-2xl text-lead text-ink-muted">{t("lead")}</p>
      </section>

      <DayClock
        stops={moments.map((m) => ({ id: m.id, time: m.time, title: m.title }))}
        label={t("dayLabel")}
      />

      {moments.map((m, i) => (
        <section
          key={m.id}
          id={m.id}
          className={`dd-moment dd-moment--${m.tone}`}
          data-theme={m.tone === "night" ? "dark" : undefined}
          aria-labelledby={`${m.id}-title`}
        >
          <div
            className={
              i % 2 ? "wrap dd-moment-in is-flipped" : "wrap dd-moment-in"
            }
          >
            <Reveal className="dd-moment-text">
              <p className="dd-time">
                <time>{m.time}</time>
              </p>
              <h2 id={`${m.id}-title`} className="dd-title">
                {m.title}
              </h2>
              <p className="dd-text">{m.text}</p>
              {m.services.length > 0 && (
                <ul className="dd-services">
                  {m.services.map((s) => (
                    <li key={s.icon}>
                      <ServiceIcon name={s.icon} />
                      <span>{serviceLabel(s)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {m.link === "restaurant" && (
                <Link
                  href="/restaurant"
                  className="db-btn db-btn--text dd-link"
                >
                  {t("restaurantLink")}
                </Link>
              )}
            </Reveal>
            {m.src && (
              <figure
                className={
                  m.id === "nuit" ? "dd-photo dd-photo--arch" : "dd-photo"
                }
              >
                <Image
                  src={m.src}
                  alt={m.alt}
                  fill
                  sizes="(min-width: 900px) 55vw, 100vw"
                  className={m.id === "nuit" ? "db-arch" : undefined}
                  priority={i === 0}
                />
              </figure>
            )}
          </div>
        </section>
      ))}

      <section className="wrap grid gap-16 py-24 md:grid-cols-2">
        <div>
          <h2 className="text-display-s">{t("locationTitle")}</h2>
          <p className="mt-6 text-lg font-semibold">{address}</p>
          {location && (
            <ul className="dd-facts mt-4">
              {location
                .split(/[·•\n]/)
                .map((s) => s.trim())
                .filter(Boolean)
                .map((s) => (
                  <li key={s}>{s}</li>
                ))}
            </ul>
          )}
          <p className="mt-8">
            <a
              href={mapHref}
              target="_blank"
              rel="noreferrer"
              className="db-btn db-btn--line"
            >
              {t("seeMap")}
            </a>
          </p>
        </div>
        <div>
          <h2 className="text-display-s">{t("knowTitle")}</h2>
          <dl className="dd-hours mt-6">
            <div>
              <dt>{t("checkIn")}</dt>
              <dd>{settings.checkInTime}</dd>
            </div>
            <div>
              <dt>{t("checkOut")}</dt>
              <dd>{settings.checkOutTime}</dd>
            </div>
          </dl>
          <ul className="dd-facts mt-6">
            {rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>

      <section data-theme="dark" className="bg-ground text-ink">
        <div className="wrap py-24 text-center">
          <h2 className="text-display-m">{t("closingTitle")}</h2>
          <p className="mx-auto mt-4 max-w-xl text-ink-muted">
            {t("closingLead")}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/rooms" className="db-btn db-btn--main">
              {t("closingCta")}
            </Link>
            <Link href="/rooms" className="db-btn db-btn--line">
              {t("closingRooms")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
