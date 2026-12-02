import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { mediaUrl } from "@/lib/media";
import { LanguageLink } from "./LanguageLink";

// TODO: mobile menu, daylight version on scroll
export function Header() {
  const t = useTranslations("nav");
  return (
    <header data-theme="dark">
      <div className="wrap flex flex-wrap items-center gap-x-8 gap-y-3 py-4 font-semibold">
        <Link href="/" aria-label={t("home")} className="mr-auto">
          <Image src={mediaUrl("brand/logo/svg/horizontal-gold.svg")} alt="Dar Banat" width={149} height={56} unoptimized priority className="h-11 w-auto md:h-14" />
        </Link>
        <nav className="flex flex-wrap items-center gap-x-6">
          <Link href="/rooms" className="py-3 hover:text-accent-text">{t("rooms")}</Link>
          <Link href="/riad" className="py-3 hover:text-accent-text">{t("riad")}</Link>
          <Link href="/contact" className="py-3 hover:text-accent-text">{t("contact")}</Link>
          <LanguageLink label={t("language")} />
        </nav>
        <Link href="/book" className="db-btn db-btn--main">{t("book")}</Link>
      </div>
    </header>
  );
}
