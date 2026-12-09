"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { saveRoom } from "@/app/admin/(protected)/rooms/actions";
import { AMENITIES } from "@/lib/amenities";
import { mediaUrl } from "@/lib/media";

type Translation = { name: string; tagline: string; description: string; view: string; beds: string };

export type RoomFormData = {
  id: string;
  slug: string;
  order: number;
  basePrice: number;
  extraGuestPrice: number | null;
  currency: string;
  maxAdults: number;
  floor: number;
  sizeM2: number | null;
  breakfastIncluded: boolean;
  active: boolean;
  amenities: string[];
  images: string[];
  coverImage: string | null;
  fr: Translation;
  en: Translation;
  es: Translation;
};

function TranslationFields({ locale, label, t, hidden }: { locale: "fr" | "en" | "es"; label: string; t: Translation; hidden?: boolean }) {
  return (
    <fieldset className="grid gap-4 border border-line p-5" style={hidden ? { display: "none" } : undefined}>
      <legend className="px-2 font-semibold">{label}</legend>
      <label className="db-field">
        Nom
        <input name={`${locale}-name`} defaultValue={t.name} required />
      </label>
      <label className="db-field">
        Accroche
        <input name={`${locale}-tagline`} defaultValue={t.tagline} />
      </label>
      <label className="db-field">
        Description
        <textarea name={`${locale}-description`} defaultValue={t.description} rows={4} className="min-h-[48px] border border-line-strong bg-ground-raised px-3.5 py-3" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="db-field">
          Vue
          <input name={`${locale}-view`} defaultValue={t.view} />
        </label>
        <label className="db-field">
          Lits
          <input name={`${locale}-beds`} defaultValue={t.beds} />
        </label>
      </div>
    </fieldset>
  );
}

export function RoomForm({ room }: { room: RoomFormData }) {
  const searchParams = useSearchParams();
  const [lang, setLang] = useState<"fr" | "en" | "es">((searchParams.get("lang") as "fr" | "en" | "es") || "fr");
  const [images, setImages] = useState<string[]>(room.images);
  const [cover, setCover] = useState<string>(room.coverImage ?? room.images[0] ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError("");
    const body = new FormData();
    body.set("file", file);
    body.set("folder", `rooms/${room.slug}`);
    const res = await fetch("/api/admin/upload", { method: "POST", body });
    setUploading(false);
    if (!res.ok) {
      setUploadError("Échec de l'envoi (format JPEG/PNG/WebP, 8 Mo max).");
      return;
    }
    const { key } = (await res.json()) as { key: string };
    setImages((prev) => [...prev, key]);
    setCover((prev) => prev || key);
    e.target.value = "";
  }

  return (
    <form action={saveRoom} className="grid max-w-[860px] gap-6">
      <input type="hidden" name="id" value={room.id} />
      {images.map((key) => (
        <input key={key} type="hidden" name="images" value={key} />
      ))}
      <input type="hidden" name="cover" value={cover} />

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="db-field">
          Slug (URL)
          <input name="slug" defaultValue={room.slug} required />
        </label>
        <label className="db-field">
          Ordre
          <input name="order" type="number" defaultValue={room.order} />
        </label>
        <label className="db-field">
          Étage (-1 = non précisé, 0, 1, 2)
          <input name="floor" type="number" min={-1} max={5} defaultValue={room.floor} />
        </label>
        <label className="db-field">
          Prix par nuit (jusqu’à 2 personnes)
          <input name="basePrice" type="number" min={0} step="1" defaultValue={room.basePrice} required />
        </label>
        <label className="db-field">
          Supplément par nuit et par personne au-delà de 2 (vide = inclus)
          <input name="extraGuestPrice" type="number" min={0} step="1" defaultValue={room.extraGuestPrice ?? ""} />
        </label>
        <label className="db-field">
          Devise
          <input name="currency" defaultValue={room.currency} required />
        </label>
        <label className="db-field">
          Voyageurs max
          <input name="maxAdults" type="number" min={1} max={12} defaultValue={room.maxAdults} required />
        </label>
        <label className="db-field">
          Surface m²
          <input name="sizeM2" type="number" min={0} defaultValue={room.sizeM2 ?? ""} />
        </label>
        <label className="db-field">
          <span>
            <input name="breakfastIncluded" type="checkbox" defaultChecked={room.breakfastIncluded} className="mr-2" />
            Petit-déjeuner inclus
          </span>
        </label>
        <label className="db-field">
          <span>
            <input name="active" type="checkbox" defaultChecked={room.active} className="mr-2" />
            En ligne
          </span>
        </label>
      </div>

      <fieldset className="grid gap-3 border border-line p-5">
        <legend className="px-2 font-semibold">Équipements</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {AMENITIES.map((a) => (
            <label key={a.key} className="flex items-center gap-2">
              <input name={`amenity-${a.key}`} type="checkbox" defaultChecked={room.amenities.includes(a.key)} />
              {a.fr}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 border border-line p-5">
        <legend className="px-2 font-semibold">Photos</legend>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {images.map((key) => {
            const src = mediaUrl(key);
            return (
              <figure key={key} className="grid gap-2">
                {src && <Image src={src} alt="" width={300} height={260} className="aspect-[4/3] w-full object-cover" />}
                <figcaption className="flex flex-wrap items-center gap-3 text-sm">
                  <label className="flex items-center gap-1">
                    <input type="radio" name="coverChoice" checked={cover === key} onChange={() => setCover(key)} />
                    Couverture
                  </label>
                  <button
                    type="button"
                    className="db-btn db-btn--text"
                    onClick={() => {
                      setImages((prev) => prev.filter((k) => k !== key));
                      if (cover === key) setCover("");
                    }}
                  >
                    Retirer
                  </button>
                </figcaption>
              </figure>
            );
          })}
          {images.length === 0 && <p className="text-ink-muted">Aucune photo pour le moment.</p>}
        </div>
        <label className="db-field">
          Ajouter une photo (JPEG/PNG/WebP, 8 Mo max)
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onUpload} disabled={uploading} />
        </label>
        {uploading && <p>Envoi en cours…</p>}
        {uploadError && (
          <p role="alert" className="font-semibold text-error">
            {uploadError}
          </p>
        )}
      </fieldset>

      <div className="db-adm-tabs">
        {(["fr", "en", "es"] as const).map((l) => (
          <button key={l} type="button" onClick={() => setLang(l)} className={lang === l ? "db-adm-tab is-active" : "db-adm-tab"}>
            {l === "fr" ? "Français" : l === "en" ? "English" : "Español"}
          </button>
        ))}
      </div>
      <TranslationFields locale="fr" label="Français" t={room.fr} hidden={lang !== "fr"} />
      <TranslationFields locale="en" label="English" t={room.en} hidden={lang !== "en"} />
      <TranslationFields locale="es" label="Español" t={room.es} hidden={lang !== "es"} />

      <button type="submit" className="db-btn db-btn--main justify-self-start">
        Enregistrer
      </button>
    </form>
  );
}
