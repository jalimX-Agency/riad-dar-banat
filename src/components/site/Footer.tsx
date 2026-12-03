import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { mediaUrl } from "@/lib/media";

export function Footer() {
  const t = useTranslations("footer");
  const nav = useTranslations("nav");
  const contact = useTranslations("contact");
  const year = new Date().getFullYear();

  const explore = [
    { href: "/", label: nav("home") },
    { href: "/rooms", label: nav("rooms") },
    { href: "/riad", label: nav("riad") },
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
            <ul className="mt-5 grid gap-3">
              {explore.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-accent-text">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-small font-semibold uppercase tracking-[0.2em] text-accent-text">{t("contactTitle")}</h2>
            <ul className="mt-5 grid gap-3">
              <li>{contact("address")}</li>
              <li>
                <a href={`mailto:${contact("email")}`} className="hover:text-accent-text">
                  {contact("email")}
                </a>
              </li>
              <li>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=M%C3%A9dina+Marrakech"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-accent-text"
                >
                  {contact("mapLink")}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-small font-semibold uppercase tracking-[0.2em] text-accent-text">{t("legalTitle")}</h2>
            <ul className="mt-5 grid gap-3">
              <li>
                <Link href="/privacy" className="hover:text-accent-text">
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
