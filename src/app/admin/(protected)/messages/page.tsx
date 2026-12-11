import Link from "next/link";
import { ArrowLeft, Mail, MessageCircle, Phone, Trash2 } from "lucide-react";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { MarkOpened, PendingButton } from "@/components/admin/PendingButton";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { getSettings, type SiteSettingsData } from "@/lib/settings";
import { deleteMessage, sendReply, setMessageRead } from "./actions";

export const dynamic = "force-dynamic";

const TZ = "Africa/Casablanca";
const fmtFull = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: TZ });
const fmtDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: TZ });
const fmtTime = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const LANG: Record<string, string> = { fr: "Français", en: "English", es: "Español" };
const LANG_FR: Record<string, string> = { fr: "français", en: "anglais", es: "espagnol" };

type Msg = { name: string; email: string; phone: string | null; locale: string };
type Filter = "all" | "unread" | "replied";

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

function shortDate(d: Date) {
  const day = (x: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(x);
  return day(d) === day(new Date()) ? fmtTime.format(d) : fmtDay.format(d);
}

/** Prefilled reply (subject + greeting + signature) in the visitor's language. */
function mailtoHref(m: Msg, settings: SiteSettingsData) {
  const first = firstName(m.name);
  const signature = ["Riad Dar Banat", "24 Derb Chorafa, Arset Loughzail, Médina, Marrakech", settings.phone, settings.email].filter(Boolean).join("\n");
  const [subject, body] =
    m.locale === "en"
      ? ["Re: Your message — Riad Dar Banat", `Hello ${first},\n\nThank you for your message.\n\n\n\nWarm regards,\n${signature}`]
      : m.locale === "es"
        ? ["Re: Su mensaje — Riad Dar Banat", `Hola ${first}:\n\nGracias por su mensaje.\n\n\n\nUn cordial saludo,\n${signature}`]
        : ["Re : Votre message — Riad Dar Banat", `Bonjour ${first},\n\nMerci pour votre message.\n\n\n\nBien cordialement,\n${signature}`];
  return `mailto:${m.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function whatsappHref(m: Msg) {
  const digits = m.phone?.replace(/\D/g, "") ?? "";
  if (digits.length < 8) return null;
  const first = firstName(m.name);
  const text =
    m.locale === "en"
      ? `Hello ${first}, this is Riad Dar Banat (Marrakech medina). Thank you for your message — `
      : m.locale === "es"
        ? `Hola ${first}, le escribimos del Riad Dar Banat (medina de Marrakech). Gracias por su mensaje — `
        : `Bonjour ${first}, ici le Riad Dar Banat (médina de Marrakech). Merci pour votre message — `;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

type SP = { id?: string; f?: string; reply?: string; reason?: string; deleted?: string };

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser();
  const sp = await searchParams;
  const filter: Filter = sp.f === "unread" || sp.f === "replied" ? sp.f : "all";
  const [all, open, settings] = await Promise.all([
    db.message.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, body: true, readAt: true, createdAt: true, _count: { select: { replies: true } } },
    }),
    sp.id ? db.message.findUnique({ where: { id: sp.id }, include: { replies: { orderBy: { sentAt: "asc" } } } }) : null,
    getSettings(),
  ]);

  const unread = all.filter((m) => !m.readAt).length;
  const replied = all.filter((m) => m._count.replies > 0).length;
  const list = all.filter((m) => (filter === "unread" ? !m.readAt : filter === "replied" ? m._count.replies > 0 : true));
  const href = (q: { id?: string; f?: Filter }) => {
    const p = new URLSearchParams();
    const f = q.f ?? filter;
    if (f !== "all") p.set("f", f);
    if (q.id) p.set("id", q.id);
    const s = p.toString();
    return `/admin/messages${s ? `?${s}` : ""}`;
  };
  const FILTERS: { id: Filter; label: string; n: number }[] = [
    { id: "all", label: "Tous", n: all.length },
    { id: "unread", label: "Non lus", n: unread },
    { id: "replied", label: "Répondus", n: replied },
  ];
  const wa = open ? whatsappHref(open) : null;
  const replyTo = settings.notifyEmail || settings.email;

  return (
    <>
      <header className="adm-pagehead">
        <div>
          <p className="adm-eyebrow">Formulaire de contact</p>
          <h1 className="adm-h1">Messages</h1>
        </div>
        {unread > 0 && <span className="adm-pill adm-pill--warn">{unread} non lu{unread > 1 ? "s" : ""}</span>}
      </header>
      {sp.deleted && <p className="adm-alert adm-alert--ok ms-alert">Message supprimé.</p>}

      <div className={open ? "ms has-open" : "ms"}>
        <section className="adm-panel ms-list" aria-label="Liste des messages">
          <nav className="ms-filters" aria-label="Filtrer les messages">
            {FILTERS.map((f) => (
              <Link key={f.id} href={href({ f: f.id, id: open?.id })} aria-current={filter === f.id ? "page" : undefined} className="ms-filter">
                {f.label} <span>{f.n}</span>
              </Link>
            ))}
          </nav>
          {list.length === 0 ? (
            <p className="adm-empty ms-empty">{all.length === 0 ? "Aucun message pour le moment. Les messages du formulaire de contact arrivent ici." : "Aucun message dans ce filtre."}</p>
          ) : (
            <ul className="ms-items">
              {list.map((m) => (
                <li key={m.id}>
                  <Link href={href({ id: m.id })} aria-current={open?.id === m.id ? "true" : undefined} className={m.readAt ? "ms-item" : "ms-item is-new"}>
                    <span className="ms-av" aria-hidden="true">
                      {initials(m.name)}
                    </span>
                    <span className="ms-item-t">
                      <span className="ms-item-top">
                        <strong>{m.name}</strong>
                        <time dateTime={m.createdAt.toISOString()}>{shortDate(m.createdAt)}</time>
                      </span>
                      <span className="ms-item-body">{m.body.replace(/\s+/g, " ").slice(0, 110)}</span>
                      <span className="ms-item-tags">
                        {!m.readAt && <span className="ms-dot">Nouveau</span>}
                        {m._count.replies > 0 && <span className="ms-replied">Répondu{m._count.replies > 1 ? ` · ${m._count.replies}` : ""}</span>}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-panel ms-read" aria-label="Message">
          {!open ? (
            <div className="ms-none">
              <Mail aria-hidden="true" />
              <p>{sp.id ? "Ce message n’existe plus." : "Choisissez un message pour le lire et y répondre."}</p>
            </div>
          ) : (
            <article className="ms-msg">
              {!open.readAt && <MarkOpened id={open.id} />}
              <Link href={href({})} className="ms-back">
                <ArrowLeft aria-hidden="true" /> Tous les messages
              </Link>
              <header className="ms-head">
                <span className="ms-av ms-av--lg" aria-hidden="true">
                  {initials(open.name)}
                </span>
                <div className="ms-head-t">
                  <h2>{open.name}</h2>
                  <p className="ms-contact">
                    <a href={`mailto:${open.email}`}>{open.email}</a>
                    {open.phone && (
                      <a href={`tel:${open.phone.replace(/[^\d+]/g, "")}`}>
                        <Phone aria-hidden="true" /> {open.phone}
                      </a>
                    )}
                  </p>
                </div>
                <p className="ms-meta">
                  {fmtFull.format(open.createdAt)}
                  <span className="adm-pill">{LANG[open.locale] ?? open.locale.toUpperCase()}</span>
                </p>
              </header>

              {sp.reply === "sent" && (
                <p className="adm-alert adm-alert--ok">
                  Réponse envoyée à {open.email}. Ses réponses arriveront sur {replyTo}.
                </p>
              )}
              {sp.reply === "failed" && <p className="adm-alert adm-alert--danger">Envoi impossible ({sp.reason}). Utilisez « Ouvrir dans mon e-mail » en attendant.</p>}
              {sp.reply === "empty" && <p className="adm-alert adm-alert--danger">Écrivez d’abord votre réponse.</p>}

              <div className="ms-thread">
                <div className="ms-bubble">
                  <p>{open.body}</p>
                </div>
                {open.replies.map((r) => (
                  <div key={r.id} className="ms-bubble ms-bubble--me">
                    <span className="ms-bubble-h">Votre réponse · {fmtFull.format(r.sentAt)}</span>
                    <p>{r.body}</p>
                  </div>
                ))}
              </div>

              <form action={sendReply} className="ms-reply">
                <input type="hidden" name="id" value={open.id} />
                <label className="adm-field">
                  <span>{open.replies.length ? "Répondre à nouveau" : "Répondre"}</span>
                  <textarea
                    name="reply"
                    rows={5}
                    required
                    lang={open.locale}
                    placeholder={open.locale === "en" ? "Write your reply in English…" : open.locale === "es" ? "Escriba su respuesta en español…" : "Écrivez votre réponse…"}
                  />
                  <small>
                    Envoyé par e-mail en {LANG_FR[open.locale] ?? "français"}, avec « {open.locale === "en" ? "Hello" : open.locale === "es" ? "Hola" : "Bonjour"} {firstName(open.name)} » au début et la signature du riad à la fin.
                  </small>
                </label>
                <div className="ms-reply-bar">
                  <PendingButton pendingLabel="Envoi…" className="adm-btn adm-btn--primary">
                    Envoyer la réponse
                  </PendingButton>
                  <a href={mailtoHref(open, settings)} className="adm-btn">
                    <Mail aria-hidden="true" /> Ouvrir dans mon e-mail
                  </a>
                  {wa && (
                    <a href={wa} target="_blank" rel="noreferrer" className="adm-btn">
                      <MessageCircle aria-hidden="true" /> WhatsApp
                    </a>
                  )}
                </div>
              </form>

              <footer className="ms-foot">
                <form action={setMessageRead}>
                  <input type="hidden" name="id" value={open.id} />
                  <input type="hidden" name="read" value="0" />
                  <button type="submit" className="bk-link">
                    Marquer comme non lu
                  </button>
                </form>
                <form action={deleteMessage}>
                  <input type="hidden" name="id" value={open.id} />
                  <ConfirmSubmit message="Supprimer définitivement ce message et ses réponses ? Cette action est irréversible." confirm="Supprimer le message" className="adm-btn adm-btn--danger">
                    <Trash2 aria-hidden="true" /> Supprimer
                  </ConfirmSubmit>
                </form>
              </footer>
            </article>
          )}
        </section>
      </div>
    </>
  );
}
