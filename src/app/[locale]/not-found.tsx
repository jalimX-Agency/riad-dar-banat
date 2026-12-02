import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <section className="wrap py-24">
      <h1 className="text-display-l">{t("title")}</h1>
      <Link href="/" className="db-btn db-btn--text mt-6">
        {t("back")}
      </Link>
    </section>
  );
}
