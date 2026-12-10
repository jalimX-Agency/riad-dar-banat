import Image from "next/image";
import Link from "next/link";
import { GalleryUpload } from "@/components/admin/GalleryUpload";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { deleteGalleryImage, saveGalleryImage } from "./actions";

const CATEGORIES: { value: string; label: string }[] = [
  { value: "patio", label: "Patio" },
  { value: "terrasse", label: "Terrasse" },
  { value: "hammam", label: "Hammam" },
  { value: "salons", label: "Salons" },
  { value: "cuisine", label: "Cuisine" },
  { value: "petit-dejeuner", label: "Petit-déjeuner" },
  { value: "entree", label: "Entrée / escaliers" },
  { value: "details", label: "Détails" },
  { value: "house", label: "Maison" },
  { value: "rooms", label: "Chambres" },
];

export default async function AdminGallery({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  await requireUser();
  const { cat } = await searchParams;
  const all = await db.galleryImage.findMany({ orderBy: { order: "asc" } });
  const images = cat ? all.filter((g) => g.category === cat) : all;
  const count = (value: string) => all.filter((g) => g.category === value).length;
  return (
    <>
      <div className="db-adm-top">
        <div>
          <p className="db-adm-date">{all.length} photo(s) · ordre d’affichage sur le site</p>
          <h1 className="db-adm-h1">Galerie</h1>
        </div>
      </div>
      <GalleryUpload />
      <div className="db-adm-tabs">
        <Link href="/admin/gallery" className={!cat ? "db-adm-tab is-active" : "db-adm-tab"}>
          Toutes <span className="db-adm-tab-n">({all.length})</span>
        </Link>
        {CATEGORIES.filter((c) => count(c.value) > 0).map((c) => (
          <Link key={c.value} href={`/admin/gallery?cat=${c.value}`} className={cat === c.value ? "db-adm-tab is-active" : "db-adm-tab"}>
            {c.label} <span className="db-adm-tab-n">({count(c.value)})</span>
          </Link>
        ))}
      </div>
      <div className="db-adm-galgrid">
        {images.map((g) => {
          const src = mediaUrl(g.key);
          const label = CATEGORIES.find((c) => c.value === g.category)?.label ?? g.category;
          return (
            <article key={g.id} className="db-adm-galcard">
              <div className="db-adm-galphoto">
                {src && <Image src={src} alt={g.altFr} width={480} height={360} />}
                <span className="db-adm-galcat">{label}</span>
                <span className="db-adm-galord">#{g.order}</span>
              </div>
              <div className="db-adm-galbody">
                <form action={saveGalleryImage} className="grid gap-3">
                  <input type="hidden" name="id" value={g.id} />
                  <div className="grid grid-cols-2 gap-3">
                    <label className="db-field">
                      Ordre
                      <input name="order" type="number" defaultValue={g.order} />
                    </label>
                    <label className="db-field">
                      Catégorie
                      <select name="category" aria-label="Catégorie" defaultValue={g.category}>
                        {CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="db-field">
                    Alt FR
                    <input name="altFr" defaultValue={g.altFr} />
                  </label>
                  <details>
                    <summary>Textes EN / ES</summary>
                    <div>
                      <label className="db-field">
                        Alt EN
                        <input name="altEn" defaultValue={g.altEn} />
                      </label>
                      <label className="db-field">
                        Alt ES
                        <input name="altEs" defaultValue={g.altEs} />
                      </label>
                    </div>
                  </details>
                  <span className="flex gap-3">
                    <button type="submit" className="db-adm-act db-adm-act--mail">
                      Enregistrer
                    </button>
                  </span>
                </form>
                <form action={deleteGalleryImage}>
                  <input type="hidden" name="id" value={g.id} />
                  <button type="submit" className="db-adm-act db-adm-act--del">
                    Supprimer la photo
                  </button>
                </form>
              </div>
            </article>
          );
        })}
        {images.length === 0 && (
          <section className="db-adm-card">
            <p className="db-adm-mut">Aucune photo dans cette catégorie.</p>
          </section>
        )}
      </div>
    </>
  );
}
