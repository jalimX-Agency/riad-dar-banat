/** Gallery categories, with where each one shows on the public site. */
export const GALLERY_CATEGORIES: { value: string; label: string; where: string }[] = [
  { value: "patio", label: "Patio", where: "Galerie et accueil" },
  { value: "terrasse", label: "Terrasse", where: "Galerie et accueil" },
  { value: "hammam", label: "Hammam", where: "Galerie et accueil" },
  { value: "salons", label: "Salons", where: "Galerie et accueil" },
  { value: "cuisine", label: "Cuisine", where: "Galerie et accueil" },
  { value: "petit-dejeuner", label: "Petit-déjeuner", where: "Galerie, accueil et restaurant" },
  { value: "entree", label: "Entrée", where: "Galerie et accueil" },
  { value: "details", label: "Détails", where: "Galerie et accueil" },
  { value: "vie-du-riad", label: "Vie du riad", where: "Galerie" },
  { value: "restaurant", label: "Restaurant", where: "Page restaurant" },
  { value: "strip", label: "Bandeau d’accueil", where: "Bandeau de photos de l’accueil" },
  { value: "medina", label: "Médina", where: "Pas affichée pour l’instant" },
  { value: "pictures", label: "Divers", where: "Pas affichée pour l’instant" },
  { value: "house", label: "Maison", where: "Accueil, si le patio n’a pas de photo" },
];

export const categoryLabel = (value: string) => GALLERY_CATEGORIES.find((c) => c.value === value)?.label ?? value;
