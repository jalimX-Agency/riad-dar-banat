import { GalleryManager } from "@/components/admin/GalleryManager";
import { requireUser } from "@/lib/admin/guard";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminGallery({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  await requireUser();
  const [{ cat }, photos] = await Promise.all([
    searchParams,
    db.galleryImage.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }], select: { id: true, key: true, category: true, altFr: true, altEn: true, altEs: true } }),
  ]);
  return (
    <>
      <header className="adm-pagehead">
        <div>
          <p className="adm-eyebrow">{photos.length} photos sur le site</p>
          <h1 className="adm-h1">Galerie</h1>
        </div>
      </header>
      <GalleryManager photos={photos} initialCat={cat} />
    </>
  );
}
