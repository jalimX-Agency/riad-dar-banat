import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { getSettings, type SiteSettingsData } from "@/lib/settings";
import { deleteMessage, sendReply, setMessageRead } from "./actions";

export const dynamic = "force-dynamic";

const fmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca" });

type Msg = { name: string; email: string; phone: string | null; body: string; locale: string };

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Prefilled reply (subject + greeting + signature) in the visitor's language. */
function replyTemplate(m: Msg, settings: SiteSettingsData): { subject: string; body: string } {
  const first = firstName(m.name);
  const signature = ["Riad Dar Banat", "24 Derb Chorafa, Arset Loughzail, Médina, Marrakech", settings.phone, settings.email]
    .filter(Boolean)
    .join("\n");
  if (m.locale === "en") {
    return {
      subject: "Re: Your message — Riad Dar Banat",
      body: `Hello ${first},\n\nThank you for your message.\n\n\n\nWarm regards,\n${signature}`,
    };
  }
  if (m.locale === "es") {
    return {
      subject: "Re: Su mensaje — Riad Dar Banat",
      body: `Hola ${first}:\n\nGracias por su mensaje.\n\n\n\nUn cordial saludo,\n${signature}`,
    };
  }
  return {
    subject: "Re : Votre message — Riad Dar Banat",
    body: `Bonjour ${first},\n\nMerci pour votre message.\n\n\n\nBien cordialement,\n${signature}`,
  };
}

function mailtoHref(m: Msg, settings: SiteSettingsData): string {
  const { subject, body } = replyTemplate(m, settings);
  return `mailto:${m.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function whatsappHref(m: Msg): string | null {
  if (!m.phone) return null;
  const digits = m.phone.replace(/\D/g, "");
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

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<{ reply?: string; to?: string; reason?: string }> }) {
  const sp = await searchParams;
  await requireUser();
  const [messages, settings] = await Promise.all([
    (db.message.findMany as (a: unknown) => Promise<Array<{ id: string; name: string; email: string; phone: string | null; body: string; locale: string; readAt: Date | null; createdAt: Date; replies: Array<{ id: string; body: string; sentAt: Date }> }>>)({ orderBy: { createdAt: "desc" }, include: { replies: { orderBy: { sentAt: "asc" } } } }),
    getSettings(),
  ]);
  const unread = messages.filter((m) => !m.readAt).length;
  return (
    <>
      <div className="db-adm-top">
        <div>
          <p className="db-adm-date">Formulaire de contact</p>
          <h1 className="db-adm-h1">Messages{unread > 0 ? ` · ${unread} non lu${unread > 1 ? "s" : ""}` : ""}</h1>
        </div>
      </div>
      {sp.reply === "sent" && <p className="db-adm-banner db-adm-banner--ok">Réponse envoyée à {sp.to} — elle arrive dans sa boîte e-mail, envoyée depuis le site (ses réponses reviennent vers l&apos;e-mail actif : {settings.notifyEmail || settings.email}).</p>}
      {sp.reply === "failed" && <p className="db-adm-banner db-adm-banner--err">Envoi impossible pour le moment ({sp.reason}). Le domaine doit être vérifié dans Resend — en attendant, utilisez « Répondre par e-mail ».</p>}
      {sp.reply === "empty" && <p className="db-adm-banner db-adm-banner--err">Écrivez d&apos;abord votre réponse.</p>}
      {messages.length === 0 && (
        <section className="db-adm-card"><p className="db-adm-mut">Aucun message pour le moment. Les messages du formulaire de contact arrivent ici.</p></section>
      )}
      <div className="db-adm-msglist">
        {messages.map((m) => {
          const wa = whatsappHref(m);
          const initials = m.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
          return (
            <article key={m.id} className={m.readAt ? "db-adm-msg" : "db-adm-msg is-new"}>
              <div className="db-adm-msg-head">
                <span className="db-adm-av db-adm-av--lg">{initials}</span>
                <span className="db-adm-msg-who">
                  <strong>{m.name}</strong>
                  <span className="db-adm-mut">{m.email}{m.phone ? ` · ${m.phone}` : ""}</span>
                </span>
                <span className="db-adm-msg-meta">
                  <span className="db-adm-mut">{fmt.format(m.createdAt)} · {m.locale.toUpperCase()}</span>
                  {!m.readAt && <span className="db-adm-pill db-adm-pill--req">NOUVEAU</span>}
                </span>
              </div>
              <p className="db-adm-msg-body">{m.body}</p>
              {m.replies.length > 0 && (
                <div className="db-adm-thread">
                  {m.replies.map((r) => (
                    <div key={r.id} className="db-adm-reply-sent">
                      <span className="db-adm-mut">Réponse envoyée · {fmt.format(r.sentAt)}</span>
                      <p>{r.body}</p>
                    </div>
                  ))}
                </div>
              )}
              <details className="db-adm-reply">
                <summary className="db-adm-act db-adm-act--mail">{m.replies.length > 0 ? "Répondre à nouveau" : "Répondre ici"}</summary>
                <form action={sendReply} className="db-adm-reply-form">
                  <input type="hidden" name="id" value={m.id} />
                  <textarea name="reply" rows={6} placeholder={m.locale === "en" ? "Write your reply… (greeting and signature are added automatically)" : m.locale === "es" ? "Escriba su respuesta… (saludo y firma automáticos)" : "Écrivez votre réponse… (bonjour et signature ajoutés automatiquement)"} />
                  <div className="db-adm-actions">
                    <button type="submit" className="db-adm-act db-adm-act--mail">Envoyer la réponse</button>
                    <a href={mailtoHref(m, settings)} className="db-adm-act db-adm-act--wa">Ouvrir dans mon e-mail à la place</a>
                  </div>
                </form>
              </details>
              <div className="db-adm-actions">
                {wa && (
                  <a href={wa} target="_blank" rel="noreferrer" className="db-adm-act db-adm-act--ok">Répondre sur WhatsApp</a>
                )}
                <form action={setMessageRead}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="read" value={m.readAt ? "0" : "1"} />
                  <button type="submit" className="db-adm-act db-adm-act--wa">{m.readAt ? "Marquer non lu" : "Marquer lu"}</button>
                </form>
                <form action={deleteMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <ConfirmSubmit message="Supprimer définitivement ce message ? Cette action est irréversible." className="db-adm-act db-adm-act--del">Supprimer</ConfirmSubmit>
                </form>
              </div>
            </article>
          );
        })}
      </div>
      <p className="db-adm-mut mt-4">
        « Répondre par e-mail » ouvre votre e-mail avec l&apos;objet, le bonjour et la signature déjà remplis, dans la langue du visiteur. « Répondre sur WhatsApp » ouvre la conversation avec un premier message prêt.
      </p>
    </>
  );
}
