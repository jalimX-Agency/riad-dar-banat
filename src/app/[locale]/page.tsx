import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { mediaUrl } from "@/lib/media";

// TODO: full-bleed hero that opens from the arch, then the booking bar (design-system/project/README.md, Motion 1)
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  return (
    <section data-theme="dark" className="py-24">
      <div className="wrap grid items-center gap-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <h1 className="text-display-xl">{t("title")}</h1>
          <p className="mt-6 max-w-[40ch] text-lead text-ink-muted">{t("lead")}</p>
        </div>
        <Image src={mediaUrl("brand/logo/svg/emblem-gold.svg")} alt="" width={904} height={857} unoptimized priority className="h-auto w-full max-w-sm justify-self-center" />
      </div>
    </section>
  );
}
