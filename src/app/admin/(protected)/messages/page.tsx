import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { getSettings, type SiteSettingsData } from "@/lib/settings";
import { deleteMessage, setMessageRead } from "./actions";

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

export default async function AdminMessagesPage() {
  await requireUser();
  const [messages, settings] = await Promise.all([
    db.message.findMany({ orderBy: { createdAt: "desc" } }),
    getSettings(),
  ]);
  const unread = messages.filter((m) => !m.readAt).length;
  return (
    <div>
      <h1 className="text-display-m">Messages{unread > 0 && <span className="ml-3 align-middle text-sm font-sans font-semibold text-rose">{unread} non lu{unread > 1 ? "s" : ""}</span>}</h1>
      <p className="mt-3 max-w-[70ch] text-sm text-ink/70">
        « Répondre par e-mail » ouvre votre e-mail avec l&apos;objet, le bonjour et la signature déjà remplis, dans la langue du visiteur — il ne reste que votre réponse à écrire au milieu. Si le visiteur a laissé un numéro, « Répondre sur WhatsApp » ouvre la conversation avec un premier message prêt.
      </p>
      {messages.length === 0 && <p className="mt-6 text-ink/70">Aucun message pour le moment. Les messages du formulaire de contact arrivent ici.</p>}
      <div className="mt-8 space-y-4">
        {messages.map((m) => {
          const wa = whatsappHref(m);
          return (
            <article key={m.id} className={`border p-5 ${m.readAt ? "border-line bg-white/60" : "border-green-700 bg-white"}`}>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="text-display-s">{m.name}</h2>
                <span className="text-sm text-ink/60">{fmt.format(m.createdAt)} · {m.locale.toUpperCase()}</span>
                {!m.readAt && <span className="text-eyebrow text-rose">Nouveau</span>}
              </div>
              <p className="mt-1 text-sm">
                <a href={`mailto:${m.email}`} className="underline">{m.email}</a>
                {m.phone && <> · {m.phone}</>}
              </p>
              <p className="mt-3 whitespace-pre-wrap">{m.body}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={mailtoHref(m, settings)} className="bg-green-950 px-3 py-1.5 text-sm font-semibold text-ivory">Répondre par e-mail</a>
                {wa && (
                  <a href={wa} target="_blank" rel="noreferrer" className="border border-green-700 px-3 py-1.5 text-sm font-semibold text-green-950">Répondre sur WhatsApp</a>
                )}
                <form action={setMessageRead}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="read" value={m.readAt ? "0" : "1"} />
                  <button className="border border-line px-3 py-1.5 text-sm font-semibold">{m.readAt ? "Marquer non lu" : "Marquer lu"}</button>
                </form>
                <form action={deleteMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <button className="border border-line px-3 py-1.5 text-sm font-semibold text-rose">Supprimer</button>
                </form>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
