"use client";

import { useState } from "react";
import { saveSettings, sendTestEmail } from "@/app/admin/(protected)/settings/actions";
import type { ServiceItem, SiteSettingsData } from "@/lib/settings";

const ICONS = [
  "pool", "jacuzzi", "breakfast", "restaurant", "reception", "room-service",
  "housekeeping", "massage", "hammam", "shuttle", "excursions", "parking",
  "wifi", "luggage", "terrace", "climate", "sparkles",
];

function MediaField({
  label,
  name,
  initial,
  accept,
  folder,
  hint,
}: {
  label: string;
  name: string;
  initial: string | null;
  accept: string;
  folder: string;
  hint: string;
}) {
  const [key, setKey] = useState(initial ?? "");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    body.set("folder", folder);
    const res = await fetch("/api/admin/upload", { method: "POST", body });
    setUploading(false);
    if (!res.ok) {
      setError("Échec de l’envoi. Vérifiez le format et la taille.");
      return;
    }
    const data = (await res.json()) as { key: string };
    setKey(data.key);
  }

  return (
    <div className="grid gap-2">
      <label className="db-field">
        {label}
        <input type="file" accept={accept} onChange={onUpload} disabled={uploading} />
      </label>
      <input type="hidden" name={name} value={key} />
      <p className="text-sm opacity-70">
        {hint} {key ? <>Actuel : <code>{key}</code></> : "Aucun fichier."}
      </p>
      {uploading && <p>Envoi en cours…</p>}
      {error && (
        <p role="alert" className="db-adm-banner db-adm-banner--err">
          {error}
        </p>
      )}
    </div>
  );
}

export function SettingsForm({ settings }: { settings: SiteSettingsData }) {
  const [services, setServices] = useState<ServiceItem[]>(
    settings.services.length ? settings.services : [{ icon: "pool", fr: "", en: "" }],
  );

  return (
    <form action={saveSettings} className="grid gap-5" style={{ maxWidth: 960 }}>
      <nav className="db-adm-tabs" style={{ marginTop: 0 }}>
        <a className="db-adm-tab" href="#reg-hero">Hero</a>
        <a className="db-adm-tab" href="#reg-resa">Réservation</a>
        <a className="db-adm-tab" href="#reg-contact">Contact</a>
        <a className="db-adm-tab" href="#reg-services">Services</a>
        <a className="db-adm-tab" href="#reg-lieu">Emplacement</a>
        <a className="db-adm-tab" href="#reg-regles">Règles</a>
      </nav>
      <section id="reg-hero" className="db-adm-panel grid gap-4">
        <div className="db-adm-panelhead"><span className="db-adm-num">1</span><h2>Hero (page d’accueil)</h2></div>
        <MediaField
          label="Vidéo hero (MP4, 60 Mo max)"
          name="heroVideoKey"
          initial={settings.heroVideoKey}
          accept="video/mp4"
          folder="hero"
          hint="La vidéo se joue derrière l'arche dorée."
        />
        <MediaField
          label="Image hero / poster (JPEG/PNG/WebP)"
          name="heroPosterKey"
          initial={settings.heroPosterKey}
          accept="image/jpeg,image/png,image/webp"
          folder="hero"
          hint="Affichée avant la vidéo et dans l'arche."
        />
      </section>

      <section id="reg-resa" className="db-adm-panel grid gap-4">
        <div className="db-adm-panelhead"><span className="db-adm-num">2</span><h2>Réservation</h2></div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="db-field">
            Acompte (% du total)
            <input name="depositPct" type="number" min={0} max={100} step="1" defaultValue={Math.round(settings.depositRate * 100)} />
          </label>
          <label className="db-field">
            Arrivée à partir de
            <input name="checkInTime" defaultValue={settings.checkInTime} />
          </label>
          <label className="db-field">
            Départ avant
            <input name="checkOutTime" defaultValue={settings.checkOutTime} />
          </label>
        </div>
      </section>

      <section id="reg-contact" className="db-adm-panel grid gap-4">
        <div className="db-adm-panelhead"><span className="db-adm-num">3</span><h2>Contact</h2></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="db-field">
            E-mail
            <input name="email" type="email" defaultValue={settings.email} />
          </label>
          <label className="db-field">
            Téléphone
            <input name="phone" defaultValue={settings.phone} />
          </label>
          <label className="db-field">
            Téléphone 2
            <input name="phone2" defaultValue={settings.phone2} />
          </label>
          <label className="db-field">
            E-mail actif — tout passe par cette adresse (notifications réservations + contact, réponses des clients, tests). Mettez votre e-mail pour tester, puis celui du riad (info@riaddarbanat.com) pour la production. Vide = e-mail du site.
            <input name="notifyEmail" defaultValue={settings.notifyEmail} />
            <span className="mt-1 flex flex-wrap items-center gap-2">
              <button type="submit" formAction={sendTestEmail} className="db-btn db-btn--line">
                Tester cet e-mail
              </button>
              <small>Envoie un e-mail de test à l&apos;adresse ci-dessus, sans enregistrer.</small>
            </span>
          </label>
          <label className="db-field">
            Lien Booking.com (vide = masqué)
            <input name="bookingUrl" defaultValue={settings.bookingUrl} />
          </label>
          <label className="db-field">
            WhatsApp
            <input name="whatsapp" defaultValue={settings.whatsapp} />
          </label>
        </div>
        <label className="db-field">
          Adresse (FR)
          <input name="addressFr" defaultValue={settings.addressFr} />
        </label>
        <label className="db-field">
          Address (EN)
          <input name="addressEn" defaultValue={settings.addressEn} />
        </label>
        <label className="db-field">
          Dirección (ES)
          <input name="addressEs" defaultValue={settings.addressEs} />
        </label>
      </section>

      <section id="reg-services" className="db-adm-panel grid gap-4">
        <div className="db-adm-panelhead"><span className="db-adm-num">4</span><h2>Services (page d’accueil)</h2></div>
        {services.map((s, i) => (
          <div key={i} className="db-adm-svcrow">
            <label className="db-field">
              Icône
              <select
                aria-label="Icône"
                name="service-icon"
                value={s.icon}
                onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)))}
              >
                {ICONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </label>
            <label className="db-field">
              Texte FR
              <input
                name="service-fr"
                value={s.fr}
                onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, fr: e.target.value } : x)))}
              />
            </label>
            <label className="db-field">
              Text EN
              <input
                name="service-en"
                value={s.en}
                onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))}
              />
            </label>
            <label className="db-field">
              Texto ES
              <input
                name="service-es"
                value={s.es ?? ""}
                onChange={(e) => setServices(services.map((x, j) => (j === i ? { ...x, es: e.target.value } : x)))}
              />
            </label>
            <button
              type="button"
              className="db-btn db-btn--text self-end"
              onClick={() => setServices(services.filter((_, j) => j !== i))}
            >
              Retirer
            </button>
          </div>
        ))}
        <button
          type="button"
          className="db-btn db-btn--line justify-self-start"
          onClick={() => setServices([...services, { icon: "sparkles", fr: "", en: "", es: "" }])}
        >
          Ajouter un service
        </button>
      </section>

      <section id="reg-lieu" className="db-adm-panel grid gap-4">
        <div className="db-adm-panelhead"><span className="db-adm-num">5</span><h2>Emplacement (page contact)</h2></div>
        <label className="db-field">
          Lieux à proximité FR (un par ligne)
          <textarea name="locationFr" rows={4} defaultValue={settings.locationFr} />
        </label>
        <label className="db-field">
          Nearby places EN (one per line)
          <textarea name="locationEn" rows={4} defaultValue={settings.locationEn} />
        </label>
        <label className="db-field">
          Lugares cercanos ES (uno por línea)
          <textarea name="locationEs" rows={4} defaultValue={settings.locationEs} />
        </label>
      </section>

      <section id="reg-regles" className="db-adm-panel grid gap-4">
        <div className="db-adm-panelhead"><span className="db-adm-num">6</span><h2>Règles de la maison</h2></div>
        <label className="db-field">
          Règles FR (une par ligne)
          <textarea name="houseRulesFr" rows={6} defaultValue={settings.houseRulesFr} />
        </label>
        <label className="db-field">
          House rules EN (one per line)
          <textarea name="houseRulesEn" rows={6} defaultValue={settings.houseRulesEn} />
        </label>
        <label className="db-field">
          Normas de la casa ES (una por línea)
          <textarea name="houseRulesEs" rows={6} defaultValue={settings.houseRulesEs} />
        </label>
      </section>

      <div className="db-adm-savebar">
        <p>Les changements sont visibles sur le site dès l’enregistrement.</p>
        <button type="submit" className="db-btn db-btn--main">
          Enregistrer les réglages
        </button>
      </div>
    </form>
  );
}
