import { Mail } from "lucide-react";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireUser } from "@/lib/admin/guard";
import { getSettings } from "@/lib/settings";
import { sendDepositTestEmail, sendTestEmail } from "./actions";
import { mailConfigured } from "@/lib/mail";

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; test?: string; to?: string; reason?: string; err?: string; dtest?: string }> }) {
  await requireUser();
  const [{ saved, test, to, reason, err, dtest }, settings] = await Promise.all([searchParams, getSettings()]);
  const configured = mailConfigured();
  return (
    <>
      <div className="db-adm-top">
        <div>
          <p className="db-adm-date">Contenu du site · visible dès l’enregistrement</p>
          <h1 className="db-adm-h1">Réglages du site</h1>
        </div>
      </div>
      {saved && <p className="db-adm-banner db-adm-banner--ok">Réglages enregistrés — le site est à jour.</p>}
      {err === "iban" && <p className="db-adm-banner db-adm-banner--err">IBAN invalide : les réglages n&apos;ont pas été enregistrés. Corrigez l&apos;IBAN dans « Paiement acompte » (28 caractères pour le Maroc : MA + 26 chiffres), puis enregistrez à nouveau.</p>}
      {dtest === "sent" && <p className="db-adm-banner db-adm-banner--ok">Exemple d&apos;e-mail acompte envoyé à {to} — vérifiez la boîte de réception (et les spams).</p>}
      {dtest === "noiban" && <p className="db-adm-banner db-adm-banner--err">Renseignez d&apos;abord l&apos;IBAN dans « Paiement acompte » et enregistrez, puis envoyez l&apos;exemple.</p>}
      {dtest === "missing" && <p className="db-adm-banner db-adm-banner--err">Indiquez l&apos;adresse e-mail de test pour l&apos;exemple d&apos;acompte.</p>}
      {dtest === "failed" && <p className="db-adm-banner db-adm-banner--err">L&apos;envoi de l&apos;exemple d&apos;acompte a échoué{reason ? ` : ${reason}` : "."}</p>}
      {test === "sent" && <p className="db-adm-banner db-adm-banner--ok">E-mail de test envoyé à {to} — vérifiez la boîte de réception (et les spams).</p>}
      {test === "failed" && (
        <p className="db-adm-banner db-adm-banner--err">
          L&apos;envoi du test a échoué{reason === "not-configured" ? " : RESEND_API_KEY / MAIL_FROM ne sont pas définis sur Vercel (ou pas encore redéployé)." : reason ? ` : ${reason}` : "."}
        </p>
      )}
      <section className="db-adm-panel mb-[18px]">
        <div className="db-adm-panelhead">
          <span className="db-adm-num"><Mail aria-hidden="true" className="h-3.5 w-3.5" /></span>
          <h2>Tester l&apos;envoi d&apos;e-mails</h2>
          <span className={`db-adm-pill ${configured ? "db-adm-pill--conf" : "db-adm-pill--can"}`}>
            {configured ? "Resend configuré" : "Resend non configuré"}
          </span>
        </div>
        <p className="db-adm-mut max-w-[68ch]">
          {configured
            ? "Les clés Resend sont sur le serveur. Envoyez un test : s’il échoue, le message dira la raison exacte (domaine non vérifié, etc.)."
            : "RESEND_API_KEY / MAIL_FROM manquent sur Vercel (ou le site n’a pas été redéployé après leur ajout)."}
        </p>
        <form action={sendTestEmail} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="db-field">
            Adresse de test
            <input name="testEmail" type="email" required defaultValue={settings.notifyEmail || settings.email} />
          </label>
          <button type="submit" className="db-btn db-btn--main">Envoyer un e-mail de test</button>
        </form>
      </section>
      <SettingsForm settings={settings} />
      <section className="db-adm-panel mt-[18px]">
        <div className="db-adm-panelhead">
          <span className="db-adm-num">€</span>
          <h2>Tester l&apos;e-mail d&apos;acompte</h2>
        </div>
        <p className="db-adm-mut max-w-[68ch]">
          Envoie un exemple de l&apos;e-mail d&apos;acompte (réservation fictive, vos coordonnées bancaires enregistrées) à l&apos;adresse de test que vous saisissez — jamais à un client. Enregistrez d&apos;abord l&apos;IBAN ci-dessus.
        </p>
        <form action={sendDepositTestEmail} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="db-field">
            Adresse de test
            <input name="depositTestEmail" type="email" required placeholder="votre e-mail de test" />
          </label>
          <button type="submit" className="db-btn db-btn--main">Envoyer l&apos;exemple d&apos;acompte</button>
        </form>
      </section>
    </>
  );
}
