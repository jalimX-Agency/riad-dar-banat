import { SettingsForm } from "@/components/admin/SettingsForm";
import { requireUser } from "@/lib/admin/guard";
import { getSettings } from "@/lib/settings";
import { mailConfigured } from "@/lib/mail";
import { sendDepositTestEmail, sendTestEmail } from "./actions";

export const dynamic = "force-dynamic";

type SP = { saved?: string; test?: string; to?: string; reason?: string; err?: string; dtest?: string; tab?: string };

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser();
  const [{ saved, test, to, reason, err, dtest, tab }, settings] = await Promise.all([searchParams, getSettings()]);
  const configured = mailConfigured();

  const emailsPanel = (
    <>
      <section className="st-sec">
        <header>
          <h2>
            Envoi d’e-mails
            <span className={configured ? "adm-pill adm-pill--ok" : "adm-pill db-adm-pill--can"}>{configured ? "Resend configuré" : "Resend non configuré"}</span>
          </h2>
          <p className="adm-muted">
            {configured
              ? "Envoyez un test. S’il échoue, le message donne la raison exacte (domaine non vérifié, etc.)."
              : "RESEND_API_KEY et MAIL_FROM manquent sur Vercel, ou le site n’a pas été redéployé après leur ajout."}
          </p>
        </header>
        <form action={sendTestEmail} className="st-inline">
          <label className="adm-field">
            <span>Adresse de test</span>
            <input name="testEmail" type="email" required defaultValue={settings.notifyEmail || settings.email} />
          </label>
          <button type="submit" className="adm-btn adm-btn--primary">
            Envoyer un e-mail de test
          </button>
        </form>
      </section>
      <section className="st-sec">
        <header>
          <h2>E-mail d’acompte</h2>
          <p className="adm-muted">Un exemple avec une réservation fictive et vos coordonnées bancaires enregistrées, envoyé à l’adresse de test seulement, jamais à un client. Enregistrez d’abord l’IBAN.</p>
        </header>
        <form action={sendDepositTestEmail} className="st-inline">
          <label className="adm-field">
            <span>Adresse de test</span>
            <input name="depositTestEmail" type="email" required placeholder="vous@exemple.com" />
          </label>
          <button type="submit" className="adm-btn" disabled={!settings.bankIban}>
            Envoyer l’exemple d’acompte
          </button>
        </form>
        {!settings.bankIban && <p className="adm-muted">Disponible quand un IBAN est enregistré (Réservation et acompte).</p>}
      </section>
    </>
  );

  return (
    <>
      <header className="adm-pagehead">
        <div>
          <p className="adm-eyebrow">Contenu et fonctionnement du site</p>
          <h1 className="adm-h1">Réglages</h1>
        </div>
      </header>
      <div aria-live="polite">
        {saved && <p className="adm-alert adm-alert--ok">Réglages enregistrés. Le site est à jour.</p>}
        {err === "iban" && <p className="adm-alert adm-alert--danger">IBAN invalide : rien n’a été enregistré. Corrigez-le (Maroc : MA + 26 chiffres), puis enregistrez à nouveau.</p>}
        {test === "sent" && <p className="adm-alert adm-alert--ok">E-mail de test envoyé à {to}. Vérifiez la boîte de réception et les spams.</p>}
        {test === "failed" && (
          <p className="adm-alert adm-alert--danger">
            L’envoi du test a échoué{reason === "not-configured" ? " : RESEND_API_KEY / MAIL_FROM ne sont pas définis sur Vercel (ou pas encore redéployé)." : reason ? ` : ${reason}` : "."}
          </p>
        )}
        {dtest === "sent" && <p className="adm-alert adm-alert--ok">Exemple d’e-mail d’acompte envoyé à {to}. Vérifiez la boîte de réception et les spams.</p>}
        {dtest === "noiban" && <p className="adm-alert adm-alert--danger">Enregistrez d’abord l’IBAN dans « Réservation et acompte », puis envoyez l’exemple.</p>}
        {dtest === "missing" && <p className="adm-alert adm-alert--danger">Indiquez l’adresse e-mail de test.</p>}
        {dtest === "failed" && <p className="adm-alert adm-alert--danger">L’envoi de l’exemple d’acompte a échoué{reason ? ` : ${reason}` : "."}</p>}
      </div>
      <SettingsForm settings={settings} initialTab={tab ?? (err === "iban" ? "reservation" : undefined)} emailsPanel={emailsPanel} />
    </>
  );
}
