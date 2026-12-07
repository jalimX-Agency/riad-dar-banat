import Image from "next/image";
import { GalleryUpload } from "@/components/admin/GalleryUpload";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { deleteGalleryImage, saveGalleryImage } from "./actions";

export default async function AdminGallery() {
  await requireUser();
  const images = await db.galleryImage.findMany({ orderBy: { order: "asc" } });
  return (
    <>
      <h1 className="text-display-m">Galerie</h1>
      <div className="mt-8">
        <GalleryUpload />
      </div>
      <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((g) => {
          const src = mediaUrl(g.key);
          return (
            <figure key={g.id} className="grid gap-3">
              {src && <Image src={src} alt={g.altFr} width={480} height={360} className="aspect-[4/3] w-full object-cover" />}
              <form action={saveGalleryImage} className="grid gap-3">
                <input type="hidden" name="id" value={g.id} />
                <div className="grid grid-cols-2 gap-3">
                  <label className="db-field">
                    Ordre
                    <input name="order" type="number" defaultValue={g.order} />
                  </label>
                  <label className="db-field">
                    Catégorie
                    <select name="category" defaultValue={g.category}>
                      <option value="patio">Patio</option>
                      <option value="terrasse">Terrasse</option>
                      <option value="hammam">Hammam</option>
                      <option value="salons">Salons</option>
                      <option value="cuisine">Cuisine</option>
                      <option value="petit-dejeuner">Petit-déjeuner</option>
                      <option value="entree">Entrée / escaliers</option>
                      <option value="details">Détails</option>
                      <option value="house">Maison</option>
                      <option value="rooms">Chambres</option>
                    </select>
                  </label>
                </div>
                <label className="db-field">
                  Alt FR
                  <input name="altFr" defaultValue={g.altFr} />
                </label>
                <label className="db-field">
                  Alt EN
                  <input name="altEn" defaultValue={g.altEn} />
                </label>
                <label className="db-field">
                  Alt ES
                  <input name="altEs" defaultValue={g.altEs} />
                </label>
                <span className="flex gap-3">
                  <button type="submit" className="db-btn db-btn--line">
                    Enregistrer
                  </button>
                </span>
              </form>
              <form action={deleteGalleryImage}>
                <input type="hidden" name="id" value={g.id} />
                <button type="submit" className="db-btn db-btn--text">
                  Supprimer
                </button>
              </form>
            </figure>
          );
        })}
        {images.length === 0 && <p className="text-ink-muted">Aucune photo dans la galerie.</p>}
      </div>
    </>
  );
}
