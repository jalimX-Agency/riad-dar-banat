"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ExternalLink, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { saveRoom } from "@/app/admin/(protected)/rooms/actions";
import { AMENITIES } from "@/lib/amenities";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/cn";
import { AdminTabs, TabPanel, revealInvalid } from "./AdminTabs";

type Translation = { name: string; tagline: string; description: string; view: string; beds: string };
type Lang = "fr" | "en" | "es";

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

const LANGS: { id: Lang; label: string }[] = [
  { id: "fr", label: "Français" },
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
];

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="adm-btn adm-btn--primary rm-save">
      {pending && <Loader2 className="adm-spin" aria-hidden="true" />}
      {pending ? "Enregistrement…" : "Enregistrer la chambre"}
    </button>
  );
}

export function RoomForm({ room, initialTab = "infos" }: { room: RoomFormData; initialTab?: string }) {
  const [tab, setTab] = useState(initialTab);
  const [lang, setLang] = useState<Lang>("fr");
  const [images, setImages] = useState<string[]>(room.images);
  const [cover, setCover] = useState<string>(room.coverImage ?? room.images[0] ?? "");
  const [amenities, setAmenities] = useState<string[]>(room.amenities);
  const [active, setActive] = useState(room.active);
  const [texts, setTexts] = useState<Record<Lang, Translation>>({ fr: room.fr, en: room.en, es: room.es });
  const [price, setPrice] = useState(String(room.basePrice));
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const setText = (l: Lang, k: keyof Translation, v: string) => setTexts((t) => ({ ...t, [l]: { ...t[l], [k]: v } }));
  const langDone = (l: Lang) => !!texts[l].name.trim() && !!texts[l].description.trim();

  async function upload(files: FileList | File[]) {
    const list = [...files].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (!list.length) return setUploadError("Formats acceptés : JPEG, PNG ou WebP.");
    setUploadError("");
    setUploading(list.length);
    for (const file of list) {
      const body = new FormData();
      body.set("file", file);
      body.set("folder", `rooms/${room.slug}`);
      const res = await fetch("/api/admin/upload", { method: "POST", body }).catch(() => null);
      if (!res?.ok) {
        setUploadError(`« ${file.name} » n’a pas été envoyée (JPEG, PNG ou WebP, 8 Mo max).`);
      } else {
        const { key } = (await res.json()) as { key: string };
        setImages((prev) => [...prev, key]);
        setCover((prev) => prev || key);
      }
      setUploading((n) => n - 1);
    }
  }
  const moveImage = (i: number, d: -1 | 1) =>
    setImages((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const coverSrc = mediaUrl(cover || images[0]);
  const tabs = [
    { id: "infos", label: "Infos et prix" },
    { id: "photos", label: "Photos", badge: String(images.length) },
    { id: "equip", label: "Équipements", badge: String(amenities.length) },
    { id: "textes", label: "Textes", badge: `${LANGS.filter((l) => langDone(l.id)).length}/3` },
  ];

  return (
    <form action={saveRoom} className="rm-edit" onInvalidCapture={(e) => {
        const field = e.target as HTMLInputElement;
        const l = field.closest<HTMLElement>("[data-lang]")?.dataset.lang as Lang | undefined;
        if (l && l !== lang) {
          setTab("textes");
          setLang(l);
          window.setTimeout(() => field.reportValidity(), 0);
        } else revealInvalid(e, setTab);
      }}>
      <input type="hidden" name="id" value={room.id} />
      <input type="hidden" name="tab" value={tab} />
      {images.map((key) => (
        <input key={key} type="hidden" name="images" value={key} />
      ))}
      <input type="hidden" name="cover" value={cover} />

      <div className="rm-edit-main">
        <AdminTabs tabs={tabs} value={tab} onChange={setTab} label="Sections de la chambre" />

        <TabPanel id="infos" active={tab === "infos"} className="adm-panel rm-panel">
          <section className="rm-sec">
            <h2>Prix</h2>
            <div className="rm-grid3">
              <label className="adm-field">
                <span>Prix par nuit</span>
                <input name="basePrice" type="number" min={0} step="1" inputMode="numeric" required value={price} onChange={(e) => setPrice(e.target.value)} />
                <small>Pour 2 personnes. Les prix de certaines nuits se changent dans le calendrier.</small>
              </label>
              <label className="adm-field">
                <span>
                  Supplément par personne <em>facultatif</em>
                </span>
                <input name="extraGuestPrice" type="number" min={0} step="1" inputMode="numeric" defaultValue={room.extraGuestPrice ?? ""} />
                <small>Par nuit, au-delà de 2 personnes. Vide = inclus.</small>
              </label>
              <label className="adm-field">
                <span>Devise</span>
                <select aria-label="Devise" name="currency" defaultValue={room.currency}>
                  {[...new Set([room.currency, "EUR", "MAD"])].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
          <section className="rm-sec">
            <h2>La chambre</h2>
            <div className="rm-grid3">
              <label className="adm-field">
                <span>Personnes max</span>
                <input name="maxAdults" type="number" min={1} max={12} inputMode="numeric" required defaultValue={room.maxAdults} />
              </label>
              <label className="adm-field">
                <span>
                  Surface <em>m², facultatif</em>
                </span>
                <input name="sizeM2" type="number" min={0} inputMode="numeric" defaultValue={room.sizeM2 ?? ""} />
              </label>
              <label className="adm-field">
                <span>Étage</span>
                <select aria-label="Étage" name="floor" defaultValue={String(room.floor)}>
                  <option value="-1">Non précisé</option>
                  <option value="0">Rez-de-chaussée</option>
                  <option value="1">1er étage</option>
                  <option value="2">2e étage</option>
                  <option value="3">3e étage</option>
                </select>
              </label>
            </div>
            <label className="adm-check">
              <input name="breakfastIncluded" type="checkbox" defaultChecked={room.breakfastIncluded} />
              <span>
                Petit-déjeuner inclus
                <small>Affiché sur la fiche de la chambre.</small>
              </span>
            </label>
          </section>
          <details className="rm-sec rm-adv">
            <summary>Réglages avancés</summary>
            <div className="rm-grid3">
              <label className="adm-field">
                <span>Adresse de la page</span>
                <input name="slug" defaultValue={room.slug} required pattern="[a-z0-9\-]+" title="Lettres minuscules, chiffres et tirets" />
                <small className="adm-num">/rooms/{room.slug}</small>
              </label>
              <label className="adm-field">
                <span>Ordre d’affichage</span>
                <input name="order" type="number" inputMode="numeric" defaultValue={room.order} />
                <small>1 = en premier sur le site.</small>
              </label>
            </div>
            <p className="adm-muted">Changer l’adresse casse les liens déjà partagés vers cette chambre.</p>
          </details>
        </TabPanel>

        <TabPanel id="photos" active={tab === "photos"} className="adm-panel rm-panel">
          <label
            className={cn("rm-drop", dragOver && "is-over")}
            onDragOver={(e) => (e.preventDefault(), setDragOver(true))}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              upload(e.dataTransfer.files);
            }}
          >
            {uploading ? <Loader2 className="adm-spin" aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
            <strong>{uploading ? `Envoi de ${uploading} photo${uploading > 1 ? "s" : ""}…` : "Ajouter des photos"}</strong>
            <span>Glissez-les ici ou cliquez pour choisir. JPEG, PNG ou WebP, 8 Mo max chacune.</span>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!!uploading} onChange={(e) => (e.target.files && upload(e.target.files), (e.target.value = ""))} />
          </label>
          {uploadError && (
            <p role="alert" className="adm-alert adm-alert--danger">
              {uploadError}
            </p>
          )}
          {images.length === 0 ? (
            <p className="adm-empty">Aucune photo. La première ajoutée devient la photo principale.</p>
          ) : (
            <ol className="rm-photos">
              {images.map((key, i) => {
                const src = mediaUrl(key);
                const isCover = cover === key;
                return (
                  <li key={key} className={isCover ? "is-cover" : undefined}>
                    <div className="rm-photos-img">
                      {src && <Image src={src} alt={`Photo ${i + 1}`} width={320} height={240} sizes="(max-width: 760px) 50vw, 240px" />}
                      {isCover && <span className="rm-photos-badge">Photo principale</span>}
                    </div>
                    <div className="rm-photos-bar">
                      <button type="button" className="adm-iconbtn" aria-label={`Photo ${i + 1} : avancer`} disabled={i === 0} onClick={() => moveImage(i, -1)}>
                        <ArrowLeft aria-hidden="true" />
                      </button>
                      <button type="button" className="adm-iconbtn" aria-label={`Photo ${i + 1} : reculer`} disabled={i === images.length - 1} onClick={() => moveImage(i, 1)}>
                        <ArrowRight aria-hidden="true" />
                      </button>
                      <button type="button" className="adm-iconbtn" aria-label={`Photo ${i + 1} : photo principale`} aria-pressed={isCover} onClick={() => setCover(key)}>
                        <Star aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="adm-iconbtn rm-del"
                        aria-label={`Retirer la photo ${i + 1}`}
                        onClick={() => {
                          setImages((prev) => prev.filter((k) => k !== key));
                          if (isCover) setCover(images.find((k) => k !== key) ?? "");
                        }}
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <p className="adm-muted">L’ordre ici est l’ordre de la galerie sur le site. Les photos retirées disparaissent à l’enregistrement.</p>
        </TabPanel>

        <TabPanel id="equip" active={tab === "equip"} className="adm-panel rm-panel">
          <fieldset className="rm-amen">
            <legend>Ce que la chambre offre</legend>
            {AMENITIES.map((a) => (
              <label key={a.key} className="adm-check">
                <input
                  name={`amenity-${a.key}`}
                  type="checkbox"
                  checked={amenities.includes(a.key)}
                  onChange={(e) => setAmenities((prev) => (e.target.checked ? [...prev, a.key] : prev.filter((k) => k !== a.key)))}
                />
                <span>{a.fr}</span>
              </label>
            ))}
          </fieldset>
        </TabPanel>

        <TabPanel id="textes" active={tab === "textes"} className="adm-panel rm-panel">
          <div className="rm-langs" role="group" aria-label="Langue">
            {LANGS.map((l) => (
              <button key={l.id} type="button" aria-pressed={lang === l.id} className={cn("rm-lang", lang === l.id && "is-on")} onClick={() => setLang(l.id)}>
                {l.label}
                <span className={langDone(l.id) ? "rm-lang-ok" : "rm-lang-todo"}>{langDone(l.id) ? "complet" : "à compléter"}</span>
              </button>
            ))}
          </div>
          {LANGS.map((l) => (
            <div key={l.id} hidden={lang !== l.id} className="rm-texts" data-lang={l.id}>
              <label className="adm-field">
                <span>Nom</span>
                <input name={`${l.id}-name`} value={texts[l.id].name} onChange={(e) => setText(l.id, "name", e.target.value)} required lang={l.id} />
              </label>
              <label className="adm-field">
                <span>
                  Accroche <em>une phrase</em>
                </span>
                <input name={`${l.id}-tagline`} value={texts[l.id].tagline} onChange={(e) => setText(l.id, "tagline", e.target.value)} lang={l.id} />
              </label>
              <label className="adm-field">
                <span>Description</span>
                <textarea name={`${l.id}-description`} rows={6} value={texts[l.id].description} onChange={(e) => setText(l.id, "description", e.target.value)} lang={l.id} />
                <small className="adm-num">{texts[l.id].description.length} caractères</small>
              </label>
              <div className="rm-grid2">
                <label className="adm-field">
                  <span>Vue</span>
                  <input name={`${l.id}-view`} value={texts[l.id].view} onChange={(e) => setText(l.id, "view", e.target.value)} lang={l.id} />
                </label>
                <label className="adm-field">
                  <span>Lits</span>
                  <input name={`${l.id}-beds`} value={texts[l.id].beds} onChange={(e) => setText(l.id, "beds", e.target.value)} lang={l.id} />
                </label>
              </div>
            </div>
          ))}
        </TabPanel>
      </div>

      <aside className="rm-side" aria-label="Publication">
        <div className="rm-side-photo">
          {coverSrc ? <Image src={coverSrc} alt="" width={560} height={380} sizes="320px" /> : <span className="rm-nophoto">Pas encore de photo</span>}
        </div>
        <p className="rm-side-name">{texts.fr.name || "Chambre sans nom"}</p>
        <p className="adm-muted adm-num">
          {price || 0} {room.currency === "EUR" ? "€" : room.currency} / nuit · {images.length} photo{images.length > 1 ? "s" : ""}
        </p>
        <label className="rm-switch">
          <input name="active" type="checkbox" role="switch" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <span>
            <strong>{active ? "En ligne" : "Hors ligne"}</strong>
            <small>{active ? "Visible et réservable sur le site." : "Cachée du site, rien n’est réservable."}</small>
          </span>
        </label>
        <SaveButton />
        {room.active && (
          <a href={`/fr/rooms/${room.slug}`} target="_blank" rel="noreferrer" className="rm-link">
            <ExternalLink aria-hidden="true" /> Voir la page sur le site
          </a>
        )}
      </aside>
    </form>
  );
}
