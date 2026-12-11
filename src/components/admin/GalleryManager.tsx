"use client";

import { confirmDialog } from "@/components/admin/ConfirmDialog";
import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Pencil, Trash2, X } from "lucide-react";
import { addGalleryImages, deleteGalleryImage, moveGalleryImage, saveGalleryImage } from "@/app/admin/(protected)/gallery/actions";
import { GALLERY_CATEGORIES, categoryLabel } from "@/lib/admin/gallery-categories";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/cn";

export type GalleryPhoto = { id: string; key: string; category: string; altFr: string; altEn: string; altEs: string };

export function GalleryManager({ photos, initialCat }: { photos: GalleryPhoto[]; initialCat?: string }) {
  const [cat, setCat] = useState(initialCat ?? "");
  const [target, setTarget] = useState(initialCat || "patio");
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [editing, setEditing] = useState<GalleryPhoto | null>(null);
  const [pending, start] = useTransition();

  const counts = new Map<string, number>();
  for (const p of photos) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  const known = GALLERY_CATEGORIES.filter((c) => counts.has(c.value));
  const unknown = [...counts.keys()].filter((v) => !GALLERY_CATEGORIES.some((c) => c.value === v));
  const shown = cat ? photos.filter((p) => p.category === cat) : photos;
  const missingAlt = photos.filter((p) => !p.altFr.trim()).length;
  const where = GALLERY_CATEGORIES.find((c) => c.value === cat)?.where;

  function pick(value: string) {
    setCat(value);
    if (value) setTarget(value);
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("cat", value);
    else url.searchParams.delete("cat");
    window.history.replaceState(null, "", url);
  }

  async function upload(files: FileList | File[]) {
    const list = [...files].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (!list.length) return setError("Formats acceptés : JPEG, PNG ou WebP.");
    setError("");
    setUploading(list.length);
    for (const file of list) {
      const body = new FormData();
      body.set("file", file);
      body.set("folder", "gallery");
      const res = await fetch("/api/admin/upload", { method: "POST", body }).catch(() => null);
      if (res?.ok) {
        const { key } = (await res.json()) as { key: string };
        await addGalleryImages([key], target);
      } else {
        setError(`« ${file.name} » n’a pas été envoyée (JPEG, PNG ou WebP, 8 Mo max).`);
      }
      setUploading((n) => n - 1);
    }
  }

  return (
    <>
      <section className="adm-panel gl-add" aria-label="Ajouter des photos">
        <label className="adm-field gl-add-cat">
          <span>Catégorie des nouvelles photos</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Catégorie des nouvelles photos">
            {GALLERY_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <small>{GALLERY_CATEGORIES.find((c) => c.value === target)?.where}</small>
        </label>
        <label
          className={cn("rm-drop gl-drop", dragOver && "is-over")}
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
          <span>Glissez-les ici ou cliquez pour choisir. Elles s’ajoutent à la fin de « {categoryLabel(target)} ».</span>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!!uploading} onChange={(e) => (e.target.files && upload(e.target.files), (e.target.value = ""))} />
        </label>
        {error && (
          <p role="alert" className="adm-alert adm-alert--danger gl-add-err">
            {error}
          </p>
        )}
      </section>

      <nav className="gl-cats" aria-label="Filtrer par catégorie">
        <button type="button" aria-pressed={!cat} className="gl-cat" onClick={() => pick("")}>
          Toutes <span>{photos.length}</span>
        </button>
        {known.map((c) => (
          <button key={c.value} type="button" aria-pressed={cat === c.value} className="gl-cat" onClick={() => pick(c.value)}>
            {c.label} <span>{counts.get(c.value)}</span>
          </button>
        ))}
        {unknown.map((v) => (
          <button key={v} type="button" aria-pressed={cat === v} className="gl-cat" onClick={() => pick(v)}>
            {v} <span>{counts.get(v)}</span>
          </button>
        ))}
      </nav>

      <p className="gl-note">
        {cat ? (
          <>
            <strong>{categoryLabel(cat)}</strong> · {where ?? "Catégorie inconnue du site"}. Les flèches changent l’ordre d’affichage.
          </>
        ) : (
          <>Choisissez une catégorie pour changer l’ordre des photos.{missingAlt > 0 && ` ${missingAlt} photo${missingAlt > 1 ? "s n’ont" : " n’a"} pas de description en français.`}</>
        )}
      </p>

      {shown.length === 0 ? (
        <p className="adm-empty">Aucune photo dans cette catégorie. Ajoutez-en ci-dessus.</p>
      ) : (
        <ol className={cn("gl-grid", pending && "is-busy")}>
          {shown.map((p, i) => {
            const src = mediaUrl(p.key);
            const noAlt = !p.altFr.trim();
            return (
              <li key={p.id} className="gl-tile">
                <button type="button" className="gl-tile-img" onClick={() => setEditing(p)} aria-label={`Modifier la photo ${p.altFr || p.key}`}>
                  {src && <Image src={src} alt="" width={360} height={270} sizes="(max-width: 640px) 50vw, 220px" />}
                  {cat && <span className="gl-tile-n">{i + 1}</span>}
                  {noAlt && <span className="gl-tile-warn">Sans description</span>}
                </button>
                <div className="gl-tile-bar">
                  <span className="gl-tile-t" title={p.altFr || undefined}>
                    {cat ? p.altFr || "Sans description" : categoryLabel(p.category)}
                  </span>
                  {cat && (
                    <>
                      <button type="button" className="adm-iconbtn" aria-label="Avancer" disabled={i === 0 || pending} onClick={() => start(() => moveGalleryImage(p.id, -1))}>
                        <ArrowLeft aria-hidden="true" />
                      </button>
                      <button type="button" className="adm-iconbtn" aria-label="Reculer" disabled={i === shown.length - 1 || pending} onClick={() => start(() => moveGalleryImage(p.id, 1))}>
                        <ArrowRight aria-hidden="true" />
                      </button>
                    </>
                  )}
                  <button type="button" className="adm-iconbtn" aria-label="Modifier" onClick={() => setEditing(p)}>
                    <Pencil aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <PhotoDialog photo={editing} onClose={() => setEditing(null)} />
    </>
  );
}

function PhotoDialog({ photo, onClose }: { photo: GalleryPhoto | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (photo && !d.open) d.showModal();
    if (!photo && d.open) d.close();
  }, [photo]);

  const src = photo ? mediaUrl(photo.key) : null;
  return (
    <dialog ref={ref} className="bk gl-dlg" aria-labelledby="gl-dlg-t" onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      {photo && (
        <form
          key={photo.id}
          className="bk-sheet"
          action={(fd) =>
            start(async () => {
              await saveGalleryImage(fd);
              onClose();
            })
          }
        >
          <input type="hidden" name="id" value={photo.id} />
          <header className="bk-head">
            <div className="bk-head-t">
              <p className="adm-eyebrow">Photo de la galerie</p>
              <h2 id="gl-dlg-t">{photo.altFr || "Sans description"}</h2>
            </div>
            <button type="button" className="adm-iconbtn" aria-label="Fermer" onClick={onClose}>
              <X aria-hidden="true" />
            </button>
          </header>
          <div className="bk-body gl-dlg-body">
            <div className="gl-dlg-img">{src && <Image src={src} alt="" width={720} height={540} sizes="(max-width: 760px) 90vw, 400px" />}</div>
            <div className="gl-dlg-fields">
              <label className="adm-field">
                <span>Catégorie</span>
                <select name="category" defaultValue={photo.category} aria-label="Catégorie">
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} · {c.where}
                    </option>
                  ))}
                  {!GALLERY_CATEGORIES.some((c) => c.value === photo.category) && <option value={photo.category}>{photo.category}</option>}
                </select>
              </label>
              <p className="bk-hint">La description est lue par Google et par les lecteurs d’écran. Décrivez ce qu’on voit, en une phrase.</p>
              <label className="adm-field">
                <span>Description · français</span>
                <input name="altFr" lang="fr" maxLength={200} defaultValue={photo.altFr} placeholder="Patio et bassin du riad au matin" />
              </label>
              <label className="adm-field">
                <span>English</span>
                <input name="altEn" lang="en" maxLength={200} defaultValue={photo.altEn} placeholder="The riad patio and pool in the morning" />
              </label>
              <label className="adm-field">
                <span>Español</span>
                <input name="altEs" lang="es" maxLength={200} defaultValue={photo.altEs} placeholder="El patio y la piscina del riad por la mañana" />
              </label>
            </div>
          </div>
          <footer className="bk-foot">
            <button
              type="button"
              className="adm-btn adm-btn--danger"
              disabled={pending}
              onClick={async () => {
                if (!(await confirmDialog({ title: "Supprimer cette photo du site ?", body: "Elle disparaît de la galerie. Cette action est irréversible.", confirm: "Supprimer la photo", danger: true }))) return;
                const fd = new FormData();
                fd.set("id", photo.id);
                start(async () => {
                  await deleteGalleryImage(fd);
                  onClose();
                });
              }}
            >
              <Trash2 aria-hidden="true" /> Supprimer
            </button>
            <span className="bk-foot-gap" />
            <button type="button" className="adm-btn" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className="adm-btn adm-btn--primary" disabled={pending}>
              {pending && <Loader2 className="adm-spin" aria-hidden="true" />}
              {pending ? "Enregistrement…" : "Enregistrer"}
            </button>
          </footer>
        </form>
      )}
    </dialog>
  );
}
