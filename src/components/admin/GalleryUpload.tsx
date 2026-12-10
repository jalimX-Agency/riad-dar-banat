"use client";

import { useState } from "react";
import { addGalleryImage } from "@/app/admin/(protected)/gallery/actions";

export function GalleryUpload() {
  const [key, setKey] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.set("file", file);
    body.set("folder", "gallery");
    const res = await fetch("/api/admin/upload", { method: "POST", body });
    setUploading(false);
    if (!res.ok) {
      setError("Échec de l'envoi (format JPEG/PNG/WebP, 8 Mo max).");
      return;
    }
    const data = (await res.json()) as { key: string };
    setKey(data.key);
  }

  return (
    <form action={addGalleryImage} className="db-adm-panel grid gap-4">
      <div className="db-adm-panelhead"><span className="db-adm-num">+</span><h2>Ajouter une photo</h2></div>
      <input type="hidden" name="key" value={key} />
      <div className="db-adm-drop">
      <label className="db-field">
        Photo (JPEG/PNG/WebP, 8 Mo max)
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onUpload} disabled={uploading} required />
      </label>
      {uploading && <p className="db-adm-mut">Envoi en cours…</p>}
      {key && <p><span className="db-adm-pill db-adm-pill--conf">Photo envoyée — prête à enregistrer</span></p>}
      </div>
      {error && (
        <p role="alert" className="db-adm-banner db-adm-banner--err">
          {error}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="db-field">
          Catégorie
          <select name="category" aria-label="Catégorie" defaultValue="house">
            <option value="house">Maison</option>
            <option value="rooms">Chambres</option>
            <option value="terrace">Terrasse</option>
            <option value="details">Détails</option>
          </select>
        </label>
        <label className="db-field">
          Texte alternatif FR
          <input name="altFr" />
        </label>
        <label className="db-field">
          Alt text EN
          <input name="altEn" />
        </label>
        <label className="db-field">
          Texto alternativo ES
          <input name="altEs" />
        </label>
      </div>
      <button type="submit" className="db-btn db-btn--main justify-self-start" disabled={!key}>
        Enregistrer la photo
      </button>
    </form>
  );
}
