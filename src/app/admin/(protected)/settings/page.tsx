import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireUser } from "@/lib/admin/guard";
import { getSettings } from "@/lib/settings";
import { sendTestEmail } from "./actions";
import { mailConfigured } from "@/lib/mail";

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; test?: string; to?: string; reason?: string }> }) {
  await requireUser();
  const [{ saved, test, to, reason }, settings] = await Promise.all([searchParams, getSettings()]);
  return (
    <>
      <h1 className="text-display-m">Réglages du site</h1>
      <p className="mt-3 max-w-[68ch]">
        Tout le contenu du site se règle ici : vidéo hero, acompte, horaires, contact, services et règles de la maison.
        Les changements sont visibles sur le site dès l’enregistrement.
      </p>
      {saved && <p className="mt-4 font-semibold text-accent-text">Réglages enregistrés.</p>}
      {test === "sent" && <p className="mt-4 font-semibold text-accent-text">E-mail de test envoyé à {to} — vérifiez la boîte de réception (et les spams).</p>}
      {test === "failed" && (
        <p className="mt-4 font-semibold text-red-700">
          L&apos;envoi du test a échoué{reason === "not-configured" ? " : RESEND_API_KEY / MAIL_FROM ne sont pas définis sur Vercel (ou pas encore redéployé)." : reason ? ` : ${reason}` : "."}
        </p>
      )}
      <section className="mt-8 border border-line p-5">
        <h2 className="text-display-m">Tester l&apos;envoi d&apos;e-mails</h2>
        <p className="mt-2 max-w-[68ch]">
          Envoi Resend : {mailConfigured() ? "configuré sur le serveur." : "non configuré sur le serveur (RESEND_API_KEY / MAIL_FROM manquants sur Vercel)."} Entrez une adresse, envoyez le test, puis mettez l&apos;adresse définitive dans « E-mail de notification » ci-dessous.
        </p>
        <form action={sendTestEmail} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="db-field">
            Adresse de test
            <input name="testEmail" type="email" required defaultValue={settings.notifyEmail || settings.email} />
          </label>
          <button type="submit" className="db-btn db-btn--main">Envoyer un e-mail de test</button>
        </form>
      </section>
      <div className="mt-8">
        <SettingsForm settings={settings} />
      </div>
    </>
  );
}
