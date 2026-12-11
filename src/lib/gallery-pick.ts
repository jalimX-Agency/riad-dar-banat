type Photo = { id: string; key: string; category: string; src: string; alt: string };

/**
 * Picks gallery photos for fixed slots on a page: the named files first, then
 * the first unused photo of a category, so a slot never shows the same photo
 * twice and keeps working if the admin removes a file.
 */
export function photoPicker(gallery: Photo[]) {
  const used = new Set<string>();
  return (files: string[], cats: string[] = []): Photo | undefined => {
    const photo =
      files.map((f) => gallery.find((g) => !used.has(g.id) && g.key === `gallery/${f}.webp`)).find(Boolean) ??
      cats.map((c) => gallery.find((g) => !used.has(g.id) && g.category === c)).find(Boolean);
    if (photo) used.add(photo.id);
    return photo;
  };
}
