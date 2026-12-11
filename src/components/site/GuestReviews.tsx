import { getTranslations } from "next-intl/server";
import type { SiteSettingsData } from "@/lib/settings";

type Props = { settings: SiteSettingsData; locale: string };

const scoreFor = (score: string, locale: string) => (locale === "en" ? score.replace(",", ".") : score.replace(".", ","));

/**
 * The Booking.com score, in one line beside a booking action. Shows nothing
 * until the owner types a score in Admin → Réglages → Avis clients.
 */
export async function ReviewScore({ settings, locale, className = "" }: Props & { className?: string }) {
  if (!settings.reviewScore) return null;
  const t = await getTranslations({ locale, namespace: "reviews" });
  const line = (
    <>
      <strong>{t("score", { score: scoreFor(settings.reviewScore, locale) })}</strong>
      <span>{settings.reviewCount > 0 ? t("countOn", { count: settings.reviewCount }) : t("on")}</span>
    </>
  );
  return (
    <p className={`gr-score ${className}`.trim()}>
      {settings.bookingUrl ? (
        <a href={settings.bookingUrl} target="_blank" rel="noreferrer">{line}</a>
      ) : (
        line
      )}
    </p>
  );
}

/**
 * Real guest reviews the owner copied into the admin. Nothing renders while
 * the list is empty: the site never shows invented proof.
 */
export async function GuestReviews({ settings, locale, max = 3, className = "" }: Props & { max?: number; className?: string }) {
  const reviews = settings.reviews.slice(0, max);
  if (reviews.length === 0) return null;
  const t = await getTranslations({ locale, namespace: "reviews" });
  const [open, close] = locale === "en" ? ["“", "”"] : ["« ", " »"];
  return (
    <section className={`gr ${className}`.trim()} aria-labelledby="gr-title">
      <div className="gr-head">
        <h2 id="gr-title" className="text-display-m">{t("title")}</h2>
        <ReviewScore settings={settings} locale={locale} />
      </div>
      <ul className="gr-list">
        {reviews.map((r) => (
          <li key={`${r.name}-${r.text.slice(0, 20)}`}>
            <blockquote>
              <p className="gr-text">{open}{r.text}{close}</p>
            </blockquote>
            <p className="gr-who">
              {r.name}
              {r.origin && <span> · {r.origin}</span>}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
