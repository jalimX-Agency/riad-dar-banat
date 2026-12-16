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
          <p className="flex items-center gap-2">
            {t("credit")}
            <a
              href="https://jalimx.com"
              target="_blank"
              rel="noreferrer"
              aria-label="JalimX"
              className="inline-flex items-center gap-2 hover:opacity-80"
            >
              {/* Exact JalimX logo paths (jalimx.com/icon.svg); ink turns white on dark, as in the file itself */}
              <svg viewBox="0 0 100 100" aria-hidden="true" className="h-6 w-6">
                <path
                  fill="#FFFFFF"
                  d="M30.98 25.96L49.85 25.96L50.91 26.41L67.65 49.09L62.17 54.57L30.98 25.96ZM36.30 41.93L46.35 42.09L40.57 60.04L38.59 63.85L36.00 67.35L30.98 71.61L26.26 73.74L20.78 74.65L9.67 74.65L8.76 74.35L8.00 73.28L8.00 72.52L9.07 67.35L10.13 66.13L11.20 65.83L19.26 65.98L23.37 65.37L27.02 63.54L29.46 61.26L31.74 57.30L36.30 41.93Z"
                />
                <path
                  fill="#2E7FB8"
                  d="M76.48 25.35L92.00 25.50L69.48 46.80L63.24 38.28L74.80 25.96L76.48 25.35ZM53.65 50.76L58.98 51.52L62.33 54.72L59.59 57.61L42.85 74.35L38.89 74.65L30.83 74.50L33.87 72.67L37.67 69.02L40.26 65.37L41.48 62.63L53.65 50.76ZM69.48 51.52L86.98 74.65L73.13 74.65L71.30 73.74L61.41 60.35L69.48 51.52Z"
                />
              </svg>
              <span aria-hidden="true" className="text-sm font-bold tracking-[0.22em]">
                JALIMX
              </span>
            </a>
          </p>
          <p>Médina · Marrakech</p>
        </div>
      </div>
    </footer>
  );
}
