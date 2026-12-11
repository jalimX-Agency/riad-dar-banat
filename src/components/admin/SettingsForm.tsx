"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import { Check, Film, ImageIcon, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { saveSettings, sendTestEmail } from "@/app/admin/(protected)/settings/actions";
import type { ReviewItem, ServiceItem, SiteSettingsData } from "@/lib/settings";
import { isValidIban } from "@/lib/iban";
import { mediaUrl } from "@/lib/media";
import { AdminTabs, TabPanel, revealInvalid } from "./AdminTabs";

const ICONS: { id: string; fr: string }[] = [
  { id: "pool", fr: "Piscine" },
  { id: "jacuzzi", fr: "Jacuzzi" },
  { id: "breakfast", fr: "Petit-déjeuner" },
  { id: "restaurant", fr: "Restaurant" },
  { id: "reception", fr: "Réception" },
  { id: "room-service", fr: "Service en chambre" },
  { id: "housekeeping", fr: "Ménage" },
  { id: "massage", fr: "Massage" },
  { id: "hammam", fr: "Hammam" },
  { id: "shuttle", fr: "Navette" },
  { id: "excursions", fr: "Excursions" },
  { id: "parking", fr: "Parking" },
  { id: "wifi", fr: "Wi-Fi" },
  { id: "luggage", fr: "Bagagerie" },
  { id: "terrace", fr: "Terrasse" },
  { id: "climate", fr: "Climatisation" },
  { id: "sparkles", fr: "Autre" },
];

export const SETTINGS_TABS = [
  { id: "accueil", label: "Page d’accueil", hint: "Vidéo, image et services" },
  { id: "reservation", label: "Réservation et acompte", hint: "Horaires, acompte, banque" },
  { id: "contact", label: "Contact", hint: "E-mails, téléphones, adresse" },
  { id: "infos", label: "Lieu et règles", hint: "À proximité, règles de la maison" },
  { id: "avis", label: "Avis clients", hint: "Note Booking.com, avis" },
  { id: "emails", label: "Tester les e-mails", hint: "Envoi de test, e-mail d’acompte" },
] as const;

function MediaField({ label, name, initial, accept, folder, hint, kind }: { label: string; name: string; initial: string | null; accept: string; folder: string; hint: string; kind: "image" | "video" }) {
  const [key, setKey] = useState(initial ?? "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const src = key ? mediaUrl(key) : null;

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    body.set("folder", folder);
    const res = await fetch("/api/admin/upload", { method: "POST", body }).catch(() => null);
    setUploading(false);
    e.target.value = "";
    if (!res?.ok) return setError("Échec de l’envoi. Vérifiez le format et la taille.");
    setKey(((await res.json()) as { key: string }).key);
  }

  return (
    <div className="st-media">
      <div className="st-media-prev">
        {src && kind === "image" ? (
          <Image src={src} alt="" width={320} height={200} sizes="160px" />
        ) : src ? (
          <span>
            <Film aria-hidden="true" /> Vidéo en ligne
          </span>
        ) : (
          <span>
            {kind === "image" ? <ImageIcon aria-hidden="true" /> : <Film aria-hidden="true" />} Aucun fichier
          </span>
        )}
      </div>
      <div className="st-media-t">
        <p className="st-media-l">{label}</p>
        <p className="adm-muted">{hint}</p>
        <label className="adm-btn st-upload">
          {uploading ? <Loader2 className="adm-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
          {uploading ? "Envoi en cours…" : src ? "Remplacer" : "Choisir un fichier"}
          <input type="file" accept={accept} onChange={onUpload} disabled={uploading} className="sr-only" />
        </label>
        <input type="hidden" name={name} value={key} />
        {error && (
          <p role="alert" className="st-err">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

function SaveBar({ hidden }: { hidden: boolean }) {
  const { pending } = useFormStatus();
  if (hidden) return null;
  return (
    <div className="st-save">
      <p>Les changements sont visibles sur le site dès l’enregistrement.</p>
      <button type="submit" disabled={pending} className="adm-btn adm-btn--primary">
        {pending && <Loader2 className="adm-spin" aria-hidden="true" />}
        {pending ? "Enregistrement…" : "Enregistrer les réglages"}
      </button>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="st-sec">
      <header>
        <h2>{title}</h2>
        {hint && <p className="adm-muted">{hint}</p>}
      </header>
      {children}
    </section>
  );
}

export function SettingsForm({ settings, initialTab, emailsPanel }: { settings: SiteSettingsData; initialTab?: string; emailsPanel: React.ReactNode }) {
  const [tab, setTab] = useState(initialTab && SETTINGS_TABS.some((t) => t.id === initialTab) ? initialTab : "accueil");
  const [services, setServices] = useState<ServiceItem[]>(settings.services.length ? settings.services : [{ icon: "pool", fr: "", en: "", es: "" }]);
  const [iban, setIban] = useState(settings.bankIban);
  const [reviews, setReviews] = useState<ReviewItem[]>(settings.reviews.length ? settings.reviews : [{ name: "", origin: "", text: "" }]);
  const editReview = (i: number, patch: Partial<ReviewItem>) => setReviews((list) => list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const ibanState = !iban.trim() ? "empty" : isValidIban(iban) ? "valid" : "invalid";
  const editService = (i: number, patch: Partial<ServiceItem>) => setServices((list) => list.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <div className="st">
      <AdminTabs tabs={[...SETTINGS_TABS]} value={tab} onChange={setTab} label="Sections des réglages" vertical />
      <div className="st-body">
        <form
          action={saveSettings}
          hidden={tab === "emails"}
          onInvalidCapture={(e) => revealInvalid(e, setTab)}
          onSubmit={(e) => {
            if (ibanState === "invalid") {
              e.preventDefault();
              setTab("reservation");
              document.getElementById("st-iban")?.focus();
            }
          }}
        >
          <input type="hidden" name="tab" value={tab} />

          <TabPanel id="accueil" active={tab === "accueil"} className="adm-panel st-panel">
            <Section title="Vidéo et image d’accueil" hint="Le haut de la page d’accueil : la vidéo se joue derrière l’arche dorée, l’image s’affiche avant elle.">
              <MediaField label="Vidéo (MP4, 60 Mo max)" name="heroVideoKey" initial={settings.heroVideoKey} accept="video/mp4" folder="hero" hint="Courte, sans son, 10 à 20 secondes." kind="video" />
              <MediaField label="Image (JPEG, PNG ou WebP)" name="heroPosterKey" initial={settings.heroPosterKey} accept="image/jpeg,image/png,image/webp" folder="hero" hint="Format paysage, 1920 px de large idéalement." kind="image" />
            </Section>
            <Section title="Services" hint="La liste des services sur la page d’accueil, dans les trois langues. Une ligne vide est ignorée.">
              <ol className="st-svc">
                {services.map((s, i) => (
                  <li key={i}>
                    <label className="adm-field">
                      <span>Icône</span>
                      <select aria-label={`Icône du service ${i + 1}`} name="service-icon" value={s.icon} onChange={(e) => editService(i, { icon: e.target.value })}>
                        {ICONS.map((icon) => (
                          <option key={icon.id} value={icon.id}>
                            {icon.fr}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="adm-field">
                      <span>Français</span>
                      <input name="service-fr" lang="fr" value={s.fr} onChange={(e) => editService(i, { fr: e.target.value })} />
                    </label>
                    <label className="adm-field">
                      <span>English</span>
                      <input name="service-en" lang="en" value={s.en} onChange={(e) => editService(i, { en: e.target.value })} />
                    </label>
                    <label className="adm-field">
                      <span>Español</span>
                      <input name="service-es" lang="es" value={s.es ?? ""} onChange={(e) => editService(i, { es: e.target.value })} />
                    </label>
                    <button type="button" className="adm-iconbtn st-svc-del" aria-label={`Retirer le service ${i + 1}`} onClick={() => setServices(services.filter((_, j) => j !== i))}>
                      <Trash2 aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
              <button type="button" className="adm-btn st-add" onClick={() => setServices([...services, { icon: "sparkles", fr: "", en: "", es: "" }])}>
                <Plus aria-hidden="true" /> Ajouter un service
              </button>
            </Section>
          </TabPanel>

          <TabPanel id="reservation" active={tab === "reservation"} className="adm-panel st-panel">
            <Section title="Horaires et acompte">
              <div className="st-grid3">
                <label className="adm-field">
                  <span>Arrivée à partir de</span>
                  <input name="checkInTime" type={/^\d{2}:\d{2}$/.test(settings.checkInTime) ? "time" : "text"} defaultValue={settings.checkInTime} />
                </label>
                <label className="adm-field">
                  <span>Départ avant</span>
                  <input name="checkOutTime" type={/^\d{2}:\d{2}$/.test(settings.checkOutTime) ? "time" : "text"} defaultValue={settings.checkOutTime} />
                </label>
                <label className="adm-field">
                  <span>Acompte demandé</span>
                  <span className="st-suffix">
                    <input name="depositPct" type="number" min={0} max={100} step="1" inputMode="numeric" defaultValue={Math.round(settings.depositRate * 100)} />
                    <span aria-hidden="true">%</span>
                  </span>
                  <small>Part du total à payer pour confirmer.</small>
                </label>
              </div>
            </Section>
            <Section
              title="Virement de l’acompte"
              hint={
                <>
                  Envoyé par e-mail au client d’une réservation <strong>directe</strong> quand elle passe en « Paiement en attente ». Les clients Booking.com et Airbnb paient par leur plateforme. Laissez l’IBAN vide pour ne rien envoyer.
                </>
              }
            >
              <div className="st-grid2">
                <label className="adm-field">
                  <span>Banque</span>
                  <input name="bankName" defaultValue={settings.bankName} placeholder="Attijariwafa Bank" />
                </label>
                <label className="adm-field">
                  <span>Titulaire du compte</span>
                  <input name="bankHolder" defaultValue={settings.bankHolder} placeholder="Riad Dar Banat" />
                </label>
                <label className="adm-field">
                  <span>IBAN</span>
                  <input id="st-iban" name="bankIban" value={iban} onChange={(e) => setIban(e.target.value)} placeholder="MA19 0077 8000 0000 0000 0000 0000" autoComplete="off" spellCheck={false} aria-invalid={ibanState === "invalid" || undefined} aria-describedby="st-iban-h" />
                  <small id="st-iban-h" className={ibanState === "valid" ? "st-ok" : ibanState === "invalid" ? "st-bad" : undefined} role={ibanState === "invalid" ? "alert" : undefined}>
                    {ibanState === "valid" ? (
                      <>
                        <Check aria-hidden="true" /> IBAN valide
                      </>
                    ) : ibanState === "invalid" ? (
                      "IBAN invalide : vérifiez les chiffres (Maroc : MA + 26 chiffres). L’enregistrement est bloqué tant qu’il est faux."
                    ) : (
                      "Maroc : MA + 26 chiffres. Un RIB seul (24 chiffres) ne suffit pas pour un virement depuis l’étranger."
                    )}
                  </small>
                </label>
                <label className="adm-field">
                  <span>SWIFT / BIC</span>
                  <input name="bankSwift" defaultValue={settings.bankSwift} placeholder="BCMAMAMC" spellCheck={false} />
                </label>
                <label className="adm-field">
                  <span>Délai pour payer l’acompte</span>
                  <span className="st-suffix">
                    <input name="depositDeadlineHours" type="number" min={0} max={720} step="1" inputMode="numeric" defaultValue={settings.depositDeadlineHours} />
                    <span aria-hidden="true">heures</span>
                  </span>
                  <small>0 = aucun délai. Ex. 48 : l’e-mail demande le virement sous 48 h et les retards sont signalés (rien n’est annulé automatiquement).</small>
                </label>
              </div>
              <div className="st-grid3">
                <label className="adm-field">
                  <span>Note dans l’e-mail · français</span>
                  <textarea name="depositNoteFr" lang="fr" rows={3} defaultValue={settings.depositNoteFr} placeholder="Merci d'envoyer la preuve du virement par WhatsApp ou e-mail." />
                </label>
                <label className="adm-field">
                  <span>English</span>
                  <textarea name="depositNoteEn" lang="en" rows={3} defaultValue={settings.depositNoteEn} placeholder="Please send the transfer proof by WhatsApp or e-mail." />
                </label>
                <label className="adm-field">
                  <span>Español</span>
                  <textarea name="depositNoteEs" lang="es" rows={3} defaultValue={settings.depositNoteEs} placeholder="Envíe el justificante de la transferencia por WhatsApp o e-mail." />
                </label>
              </div>
            </Section>
          </TabPanel>

          <TabPanel id="contact" active={tab === "contact"} className="adm-panel st-panel">
            <Section title="E-mail de réception" hint="Toutes les notifications (réservations, messages, réponses des clients) arrivent à cette adresse. Vide = l’e-mail affiché sur le site.">
              <div className="st-inline">
                <label className="adm-field">
                  <span>E-mail qui reçoit les notifications</span>
                  <input name="notifyEmail" type="email" defaultValue={settings.notifyEmail} placeholder="info@riaddarbanat.com" />
                </label>
                <button type="submit" formAction={sendTestEmail} formNoValidate className="adm-btn">
                  Envoyer un test
                </button>
              </div>
            </Section>
            <Section title="Coordonnées affichées sur le site">
              <div className="st-grid2">
                <label className="adm-field">
                  <span>E-mail</span>
                  <input name="email" type="email" defaultValue={settings.email} />
                </label>
                <label className="adm-field">
                  <span>WhatsApp</span>
                  <input name="whatsapp" type="tel" defaultValue={settings.whatsapp} placeholder="212600000000" />
                  <small>Indicatif pays sans + ni espaces.</small>
                </label>
                <label className="adm-field">
                  <span>Téléphone</span>
                  <input name="phone" type="tel" defaultValue={settings.phone} />
                </label>
                <label className="adm-field">
                  <span>
                    Téléphone 2 <em>facultatif</em>
                  </span>
                  <input name="phone2" type="tel" defaultValue={settings.phone2} />
                </label>
                <label className="adm-field st-wide">
                  <span>
                    Lien Booking.com <em>vide = masqué</em>
                  </span>
                  <input name="bookingUrl" inputMode="url" defaultValue={settings.bookingUrl} placeholder="https://www.booking.com/hotel/ma/…" />
                </label>
              </div>
            </Section>
            <Section title="Adresse">
              <div className="st-grid3">
                <label className="adm-field">
                  <span>Français</span>
                  <input name="addressFr" lang="fr" defaultValue={settings.addressFr} />
                </label>
                <label className="adm-field">
                  <span>English</span>
                  <input name="addressEn" lang="en" defaultValue={settings.addressEn} />
                </label>
                <label className="adm-field">
                  <span>Español</span>
                  <input name="addressEs" lang="es" defaultValue={settings.addressEs} />
                </label>
              </div>
            </Section>
          </TabPanel>

          <TabPanel id="infos" active={tab === "infos"} className="adm-panel st-panel">
            <Section title="À proximité" hint="Page contact. Un lieu par ligne, par exemple « Place Jemaa el-Fna · 10 min à pied ».">
              <div className="st-grid3">
                <label className="adm-field">
                  <span>Français</span>
                  <textarea name="locationFr" lang="fr" rows={6} defaultValue={settings.locationFr} />
                </label>
                <label className="adm-field">
                  <span>English</span>
                  <textarea name="locationEn" lang="en" rows={6} defaultValue={settings.locationEn} />
                </label>
                <label className="adm-field">
                  <span>Español</span>
                  <textarea name="locationEs" lang="es" rows={6} defaultValue={settings.locationEs} />
                </label>
              </div>
            </Section>
            <Section title="Règles de la maison" hint="Une règle par ligne.">
              <div className="st-grid3">
                <label className="adm-field">
                  <span>Français</span>
                  <textarea name="houseRulesFr" lang="fr" rows={8} defaultValue={settings.houseRulesFr} />
                </label>
                <label className="adm-field">
                  <span>English</span>
                  <textarea name="houseRulesEn" lang="en" rows={8} defaultValue={settings.houseRulesEn} />
                </label>
                <label className="adm-field">
                  <span>Español</span>
                  <textarea name="houseRulesEs" lang="es" rows={8} defaultValue={settings.houseRulesEs} />
                </label>
              </div>
            </Section>
          </TabPanel>

          <TabPanel id="avis" active={tab === "avis"} className="adm-panel st-panel">
            <Section title="Note Booking.com" hint="Recopiez la note et le nombre d’avis affichés sur votre page Booking.com. Laissez la note vide pour la cacher sur le site.">
              <div className="st-grid3">
                <label className="adm-field">
                  <span>Note sur 10</span>
                  <input name="reviewScore" inputMode="decimal" placeholder="9,2" pattern="^(10|[0-9]([,.][0-9])?)$" defaultValue={settings.reviewScore} />
                </label>
                <label className="adm-field">
                  <span>Nombre d’avis</span>
                  <input name="reviewCount" type="number" min={0} step={1} defaultValue={settings.reviewCount || ""} />
                </label>
              </div>
            </Section>
            <Section title="Avis de vos clients" hint="Recopiez de vrais avis (Booking.com, Google…), dans la langue du client. Trois avis suffisent, six au plus. Ils s’affichent à côté des boutons de réservation.">
              <ol className="st-reviews">
                {reviews.map((r, i) => (
                  <li key={i}>
                    <div className="st-grid3">
                      <label className="adm-field">
                        <span>Prénom du client</span>
                        <input name="review-name" value={r.name} maxLength={60} onChange={(e) => editReview(i, { name: e.target.value })} />
                      </label>
                      <label className="adm-field">
                        <span>Pays</span>
                        <input name="review-origin" value={r.origin} maxLength={60} placeholder="France" onChange={(e) => editReview(i, { origin: e.target.value })} />
                      </label>
                    </div>
                    <label className="adm-field">
                      <span>Avis</span>
                      <textarea name="review-text" rows={3} maxLength={600} value={r.text} onChange={(e) => editReview(i, { text: e.target.value })} />
                    </label>
                    <button type="button" className="adm-btn" onClick={() => setReviews(reviews.filter((_, j) => j !== i))}>
                      <Trash2 aria-hidden="true" /> Retirer cet avis
                    </button>
                  </li>
                ))}
              </ol>
              {reviews.length < 6 && (
                <button type="button" className="adm-btn st-add" onClick={() => setReviews([...reviews, { name: "", origin: "", text: "" }])}>
                  <Plus aria-hidden="true" /> Ajouter un avis
                </button>
              )}
            </Section>
          </TabPanel>

          <SaveBar hidden={tab === "emails"} />
        </form>

        <TabPanel id="emails" active={tab === "emails"} className="adm-panel st-panel">
          {emailsPanel}
        </TabPanel>
      </div>
    </div>
  );
}
