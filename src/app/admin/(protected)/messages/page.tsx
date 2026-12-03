import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { deleteMessage, setMessageRead } from "./actions";

export const dynamic = "force-dynamic";

const fmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca" });

export default async function AdminMessagesPage() {
  await requireUser();
  const messages = await db.message.findMany({ orderBy: { createdAt: "desc" } });
  const unread = messages.filter((m) => !m.readAt).length;
  return (
    <div>
      <h1 className="text-display-m">Messages{unread > 0 && <span className="ml-3 align-middle text-sm font-sans font-semibold text-rose">{unread} non lu{unread > 1 ? "s" : ""}</span>}</h1>
      {messages.length === 0 && <p className="mt-6 text-ink/70">Aucun message pour le moment. Les messages du formulaire de contact arrivent ici.</p>}
      <div className="mt-8 space-y-4">
        {messages.map((m) => (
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
              <a href={`mailto:${m.email}`} className="bg-green-950 px-3 py-1.5 text-sm font-semibold text-ivory">Répondre</a>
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
        ))}
      </div>
    </div>
  );
}
