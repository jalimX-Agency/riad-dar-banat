import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { mediaUrl } from "@/lib/media";
import { getSettings } from "@/lib/settings";

export async function Footer() {
  const [t, nav, contact, settings, locale] = await Promise.all([
    getTranslations("footer"),
    getTranslations("nav"),
    getTranslations("contact"),
    getSettings(),
    getLocale(),
  ]);
  const address = locale === "en" ? settings.addressEn : locale === "es" ? settings.addressEs || settings.addressFr : settings.addressFr;
  const year = new Date().getFullYear();

  const explore = [
    { href: "/", label: nav("home") },
    { href: "/rooms", label: nav("rooms") },
    { href: "/riad", label: nav("riad") },
    { href: "/restaurant", label: nav("restaurant") },
    { href: "/gallery", label: nav("gallery") },
    { href: "/blog", label: nav("blog") },
    { href: "/book", label: nav("book") },
    { href: "/contact", label: nav("contact") },
  ] as const;

  return (
    <footer data-theme="dark" className="pt-16">
      <div className="wrap">
        <div className="grid gap-12 pb-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Image src={mediaUrl("brand/logo/svg/primary-gold.svg")} alt="Dar Banat" width={120} height={123} unoptimized />
            <p className="mt-5 max-w-[32ch] text-lead">{t("tagline")}</p>
          </div>

          <nav aria-label={t("exploreTitle")}>
            <h2 className="text-small font-semibold uppercase tracking-[0.2em] text-accent-text">{t("exploreTitle")}</h2>
            <ul className="mt-5 grid gap-0 md:gap-3">
              {explore.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-flex min-h-11 items-center hover:text-accent-text md:min-h-0">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-small font-semibold uppercase tracking-[0.2em] text-accent-text">{t("contactTitle")}</h2>
            <ul className="mt-5 grid gap-0 md:gap-3">
              <li>{address}</li>
              <li>
                <a href={`mailto:${settings.email}`} className="inline-flex min-h-11 items-center hover:text-accent-text md:min-h-0">
                  {settings.email}
                </a>
              </li>
              {[settings.phone, settings.phone2].filter(Boolean).map((p) => (
                <li key={p}>
                  <a href={`tel:${p.replace(/[^+\d]/g, "")}`} className="inline-flex min-h-11 items-center hover:text-accent-text md:min-h-0">
                    {p}
                  </a>
                </li>
              ))}
              {(settings.whatsapp || settings.phone) && (
                <li>
                  <a
                    href={`https://wa.me/${(settings.whatsapp || settings.phone).replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center hover:text-accent-text md:min-h-0"
                  >
                    {contact("whatsappLabel")}
                  </a>
                </li>
              )}
              {settings.bookingUrl && (
                <li>
                  <a href={settings.bookingUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center hover:text-accent-text md:min-h-0">
                    {contact("bookingLabel")}
                  </a>
                </li>
              )}
              <li>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center hover:text-accent-text md:min-h-0"
                >
                  {contact("mapLink")}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-small font-semibold uppercase tracking-[0.2em] text-accent-text">{t("legalTitle")}</h2>
            <ul className="mt-5 grid gap-0 md:gap-3">
              <li>
                <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-accent-text md:min-h-0">
                  {t("privacy")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-6 text-small opacity-80">
          <p>
            © {year} Dar Banat. {t("rights")}
          </p>
          <p>Médina · Marrakech</p>
        </div>
      </div>
    </footer>
  );
}
