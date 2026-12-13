import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { Check, MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { bookingToken, verifyBookingToken } from "@/lib/booking-access";
import { proofInfo } from "@/lib/proofs";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/media";
import { formatPrice } from "@/lib/format";
import { formatIban } from "@/lib/iban";
import { OTA_SOURCES } from "@/lib/admin/booking-sources";
import { ProofUpload } from "@/components/site/ProofUpload";
import { groupIds } from "@/lib/booking-group";

/**
 * The guest's private booking page, reached only through the signed link in their e-mails.
 * Shows the booking, where it stands, how to pay the deposit, and takes the proof of the transfer.
 * Always rendered fresh (status changes), never indexed, never cached.
 */
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; id: string; token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "reservation" });
  return { title: t("title"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

const STEPS = ["REQUESTED", "PAYMENT_PENDING", "PAYMENT_REVIEW", "CONFIRMED"] as const;

export default async function ReservationPage({ params }: Props) {
  const { locale, id, token } = await params;
  setRequestLocale(locale);
  if (!verifyBookingToken(id, token)) notFound();

  const [ids, settings, t] = await Promise.all([groupIds(id), getSettings(), getTranslations({ locale, namespace: "reservation" })]);
  if (!ids.length) notFound();
  // every room booked together; a room cancelled on its own drops out while the rest stays
  const all = await db.booking.findMany({
    where: { id: { in: ids } },
    select: {
      id: true, status: true, source: true, guestName: true, guests: true, checkIn: true, checkOut: true,
      totalPrice: true, depositDue: true, currency: true,
      room: { select: { slug: true, coverImage: true, images: true, translations: { select: { locale: true, name: true } } } },
    },
  });
  all.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  const self = all.find((b) => b.id === id);
  if (!self) notFound();
  const live = all.filter((b) => b.status !== "CANCELLED");
  const members = self.status === "CANCELLED" ? [self] : live;
  const booking = members[0];

  const ref = ids[0].slice(-8).toUpperCase();
  const nameOf = (b: (typeof all)[number]) => b.room.translations.find((x) => x.locale === locale)?.name ?? b.room.translations[0]?.name ?? b.room.slug;
  const roomName = members.map(nameOf).join(" + ");
  const cover = mediaUrl(booking.room.coverImage ?? booking.room.images[0]);
  const intl = locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : "en-GB";
  const day = new Intl.DateTimeFormat(intl, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const nights = Math.round((booking.checkOut.getTime() - booking.checkIn.getTime()) / 86_400_000);
  const total = Math.round(members.reduce((n, b) => n + Number(b.totalPrice), 0) * 100) / 100;
  const deposit = Math.round(members.reduce((n, b) => n + Number(b.depositDue), 0) * 100) / 100;
  const guests = members.reduce((n, b) => n + b.guests, 0);
  const ota = OTA_SOURCES[booking.source];
  const status = booking.status;
  const cancelled = status === "CANCELLED";
  const stepIndex = STEPS.indexOf(status as (typeof STEPS)[number]);
  const canSendProof = !ota && deposit > 0 && (status === "PAYMENT_PENDING" || status === "PAYMENT_REVIEW");
  // the proof is kept on the reservation's lead booking, whichever room link the guest opened
  const proof = canSendProof || status === "CONFIRMED" ? await proofInfo(ids[0]) : null;
  const bankNote = locale === "en" ? settings.depositNoteEn : locale === "es" ? settings.depositNoteEs : settings.depositNoteFr;
  const wa = (settings.whatsapp || settings.phone).replace(/\D/g, "");

  return (
    <section className="wrap pb-24 pt-36">
      <header className="rv-head">
        <h1 className="text-display-l">{t("heading", { name: booking.guestName.split(" ")[0] })}</h1>
        <p className="text-lead">{t("ref", { ref })}</p>
      </header>

      {cancelled ? (
        <p className="rv-cancelled" role="status">{t("cancelled")}</p>
      ) : (
        <ol className="rv-steps" aria-label={t("progress")}>
          {STEPS.map((s, i) => (
            <li key={s} className={i < stepIndex ? "is-done" : i === stepIndex ? "is-now" : undefined} aria-current={i === stepIndex ? "step" : undefined}>
              <span className="rv-dot" aria-hidden="true">{i < stepIndex ? <Check /> : i + 1}</span>
              <span>{t(`step.${s}`)}</span>
            </li>
          ))}
        </ol>
      )}

      {!cancelled && (
        <p className="rv-now" role="status">
          {ota ? t("viaOta", { channel: ota }) : t(`now.${status}`)}
        </p>
      )}

      <div className="rv-grid">
        <article className="rv-stay" aria-labelledby="rv-stay-title">
          {cover && <Image src={cover} alt={roomName} width={720} height={540} sizes="(min-width: 900px) 420px, 100vw" className="rv-photo" />}
          <h2 id="rv-stay-title" className="text-display-s">{members.length > 1 ? t("roomsCount", { count: members.length }) : roomName}</h2>
          <dl className="rv-dl">
            {members.length > 1 && (
              <div>
                <dt>{t("rooms")}</dt>
                <dd>
                  {members.map((b) => (
                    <span key={b.id} className="block">
                      {nameOf(b)} · {t("adults", { count: b.guests })}
                    </span>
                  ))}
                </dd>
              </div>
            )}
            <div><dt>{t("arrival")}</dt><dd>{day.format(booking.checkIn)}</dd></div>
            <div><dt>{t("departure")}</dt><dd>{day.format(booking.checkOut)}</dd></div>
            <div><dt>{t("stay")}</dt><dd>{t("nights", { count: nights })} · {t("adults", { count: guests })}</dd></div>
            <div><dt>{t("total")}</dt><dd>{formatPrice(total, booking.currency, locale)}</dd></div>
            {!ota && deposit > 0 && (
              <>
                <div><dt>{t("deposit")}</dt><dd>{formatPrice(deposit, booking.currency, locale)}</dd></div>
                <div><dt>{t("balance")}</dt><dd>{formatPrice(total - deposit, booking.currency, locale)}</dd></div>
              </>
            )}
          </dl>
        </article>

        <div className="rv-side">
          {canSendProof && settings.bankIban && (
            <section className="rv-block" aria-labelledby="rv-bank">
              <h2 id="rv-bank" className="rv-h">{t("bankTitle", { amount: formatPrice(deposit, booking.currency, locale) })}</h2>
              <dl className="rv-dl rv-dl--bank">
                {settings.bankName && <div><dt>{t("bank")}</dt><dd>{settings.bankName}</dd></div>}
                {settings.bankHolder && <div><dt>{t("holder")}</dt><dd>{settings.bankHolder}</dd></div>}
                <div><dt>IBAN</dt><dd className="rv-mono">{formatIban(settings.bankIban)}</dd></div>
                {settings.bankSwift && <div><dt>SWIFT / BIC</dt><dd className="rv-mono">{settings.bankSwift}</dd></div>}
                <div><dt>{t("transferRef")}</dt><dd className="rv-mono">{ref}</dd></div>
              </dl>
              {bankNote && <p className="rv-note">{bankNote}</p>}
            </section>
          )}

          {canSendProof && (
            <section className="rv-block" aria-labelledby="rv-proof">
              <h2 id="rv-proof" className="rv-h">{t("proofTitle")}</h2>
              {/* Only this page's strings go to the browser, not the whole site's. */}
              <NextIntlClientProvider messages={{ reservation: ((await getMessages()) as Record<string, unknown>).reservation } as never}>
                <ProofUpload
                  bookingId={ids[0]}
                  token={ids[0] === id ? token : bookingToken(ids[0])}
                  sent={proof ? { name: proof.name, at: proof.uploadedAt } : null}
                />
              </NextIntlClientProvider>
            </section>
          )}

          {status === "CONFIRMED" && (
            <section className="rv-block">
              <h2 className="rv-h">{t("confirmedTitle")}</h2>
              <p>{t("confirmedText", { checkIn: settings.checkInTime, checkOut: settings.checkOutTime })}</p>
            </section>
          )}

          {wa && (
            <a className="db-btn db-btn--line rv-wa" href={`https://wa.me/${wa}?text=${encodeURIComponent(t("waText", { ref }))}`} target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden="true" size={20} strokeWidth={1.5} />
              {t("whatsapp")}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
