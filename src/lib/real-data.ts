import type { ServiceItem } from "@/lib/settings";

/**
 * Real Riad Dar Banat content, from the owner's report (December 2026) and
 * the sorted photo set. Loaded once from the admin "Import données réelles"
 * page into the database + R2; afterwards everything is edited in the
 * dashboard. Prices are per night and include breakfast.
 */

export type RealRoom = {
  slug: string;
  order: number;
  basePrice: number; // per night, up to 2 guests
  extraGuestPrice: number | null; // per night per guest beyond 2
  maxAdults: number;
  sizeM2: number;
  amenities: string[];
  photoKeys: string[]; // R2 keys, first = cover
  fr: { name: string; tagline: string; description: string; beds: string };
  en: { name: string; tagline: string; description: string; beds: string };
  es: { name: string; tagline: string; description: string; beds: string };
};

const roomPhotos = (slug: string, count: number) =>
  Array.from({ length: count }, (_, i) => `rooms/${slug}/${String(i + 1).padStart(2, "0")}.webp`);

const AMENITIES = ["privateBathroom", "airConditioning", "heating", "wifi"];

const smallFr = (name: string) => ({
  name,
  tagline: "20 m² pour deux, salle de bain privée",
  description:
    "Chambre de 20 m² pensée pour un couple, avec un lit king-size et sa propre salle de bain (WC et douche). Climatisation, chauffage et Wi-Fi. Le petit-déjeuner est inclus dans le tarif.",
  beds: "1 lit king-size",
});
const smallEn = (name: string) => ({
  name,
  tagline: "20 m² for two, private bathroom",
  description:
    "A 20 m² room made for a couple, with a king-size bed and its own bathroom (toilet and shower). Air conditioning, heating and Wi-Fi. Breakfast is included in the rate.",
  beds: "1 king-size bed",
});
const largeFr = (name: string) => ({
  name,
  tagline: "30 m² pour deux ou trois, bébé bienvenu",
  description:
    "Grande chambre de 30 m² avec un lit king-size et un lit simple : deux ou trois voyageurs, et un bébé peut se joindre gratuitement. Salle de bain privée (WC et douche), climatisation, chauffage et Wi-Fi. Le petit-déjeuner est inclus dans le tarif.",
  beds: "1 lit king-size + 1 lit simple",
});
const smallEs = (name: string) => ({
  name,
  tagline: "20 m² para dos, baño privado",
  description:
    "Habitación de 20 m² pensada para una pareja, con cama king-size y su propio baño (WC y ducha). Aire acondicionado, calefacción y Wi-Fi. El desayuno está incluido en la tarifa.",
  beds: "1 cama king-size",
});
const largeEs = (name: string) => ({
  name,
  tagline: "30 m² para dos o tres, bebé bienvenido",
  description:
    "Habitación grande de 30 m² con cama king-size y cama individual: dos o tres huéspedes, y un bebé puede unirse gratis. Baño privado (WC y ducha), aire acondicionado, calefacción y Wi-Fi. El desayuno está incluido en la tarifa.",
  beds: "1 cama king-size + 1 cama individual",
});
const largeEn = (name: string) => ({
  name,
  tagline: "30 m² for two or three, baby welcome",
  description:
    "A large 30 m² room with a king-size bed and a single bed: two or three guests, and a baby can join free of charge. Private bathroom (toilet and shower), air conditioning, heating and Wi-Fi. Breakfast is included in the rate.",
  beds: "1 king-size bed + 1 single bed",
});

export const REAL_ROOMS: RealRoom[] = [
  { slug: "razane", order: 1, basePrice: 85, extraGuestPrice: null, maxAdults: 2, sizeM2: 20, amenities: AMENITIES, photoKeys: roomPhotos("razane", 9), fr: smallFr("Razan"), en: smallEn("Razan"), es: smallEs("Razan") },
  { slug: "sara", order: 2, basePrice: 110, extraGuestPrice: 20, maxAdults: 3, sizeM2: 30, amenities: AMENITIES, photoKeys: roomPhotos("sara", 7), fr: largeFr("Sara"), en: largeEn("Sara"), es: largeEs("Sara") },
  { slug: "kenza", order: 3, basePrice: 110, extraGuestPrice: 20, maxAdults: 3, sizeM2: 30, amenities: AMENITIES, photoKeys: roomPhotos("kenza", 6), fr: largeFr("Kenza"), en: largeEn("Kenza"), es: largeEs("Kenza") },
  { slug: "ghita", order: 4, basePrice: 110, extraGuestPrice: 20, maxAdults: 3, sizeM2: 30, amenities: AMENITIES, photoKeys: roomPhotos("ghita", 6), fr: largeFr("Ghita"), en: largeEn("Ghita"), es: largeEs("Ghita") },
  { slug: "chahrazad", order: 5, basePrice: 85, extraGuestPrice: null, maxAdults: 2, sizeM2: 20, amenities: AMENITIES, photoKeys: roomPhotos("chahrazad", 9), fr: smallFr("Sheherazade"), en: smallEn("Sheherazade"), es: smallEs("Sheherazade") },
  { slug: "amira", order: 6, basePrice: 110, extraGuestPrice: 20, maxAdults: 3, sizeM2: 30, amenities: AMENITIES, photoKeys: roomPhotos("amira", 9), fr: largeFr("Amira"), en: largeEn("Amira"), es: largeEs("Amira") },
];

export const REAL_SERVICES: ServiceItem[] = [
  { icon: "pool", fr: "Piscine au rez-de-chaussée, chaude ou froide", en: "Ground-floor pool, hot or cold", es: "Piscina en la planta baja, caliente o fría" },
  { icon: "jacuzzi", fr: "Jacuzzi sur la terrasse, chaud ou froid", en: "Terrace jacuzzi, hot or cold", es: "Jacuzzi en la terraza, caliente o frío" },
  { icon: "terrace", fr: "Coin salon marocain sur la terrasse", en: "Moroccan sitting area on the terrace", es: "Rincón salón marroquí en la terraza" },
  { icon: "breakfast", fr: "Petit-déjeuner inclus", en: "Breakfast included", es: "Desayuno incluido" },
  { icon: "restaurant", fr: "Restaurant", en: "Restaurant", es: "Restaurante" },
  { icon: "reception", fr: "Réception 24 h/24", en: "24/7 reception", es: "Recepción 24 h" },
  { icon: "room-service", fr: "Service en chambre", en: "Room service", es: "Servicio de habitaciones" },
  { icon: "housekeeping", fr: "Ménage", en: "Housekeeping", es: "Limpieza" },
  { icon: "massage", fr: "Massage, spa et hammam", en: "Massage, spa and hammam", es: "Masaje, spa y hammam" },
  { icon: "shuttle", fr: "Navette aéroport", en: "Airport shuttle", es: "Traslado al aeropuerto" },
  { icon: "excursions", fr: "Excursions", en: "Excursions", es: "Excursiones" },
  { icon: "luggage", fr: "Consigne à bagages", en: "Luggage storage", es: "Consigna de equipaje" },
  { icon: "parking", fr: "Parking payant à la porte du riad, ouvert 24 h/24", en: "Paid parking at the riad door, open 24 hours", es: "Aparcamiento de pago a la puerta del riad, abierto 24 h" },
  { icon: "wifi", fr: "Wi-Fi", en: "Wi-Fi", es: "Wi-Fi" },
  { icon: "climate", fr: "Climatisation et chauffage", en: "Air conditioning and heating", es: "Aire acondicionado y calefacción" },
];

export const REAL_SETTINGS = {
  depositRate: 0.2,
  checkInTime: "13:00",
  checkOutTime: "12:00",
  phone: "+212 657-088732",
  phone2: "+212 660-675718",
  whatsapp: "+212 657-088732",
  email: "info@riaddarbanat.com",
  bookingUrl: "https://www.booking.com/hotel/ma/riad-dar-banat-mrksh.fr.html",
  addressFr: "24 Derb Chorafa, Arset Loughzail, Médina, Marrakech",
  addressEn: "24 Derb Chorafa, Arset Loughzail, Medina, Marrakech",
  addressEs: "24 Derb Chorafa, Arset Loughzail, Medina, Marrakech",
  heroVideoKey: "hero/hero-v4.mp4",
  heroPosterKey: "hero/poster-v4.webp",
  locationFr: [
    "Jemaa el-Fnaa — 5 minutes à pied",
    "Palais Bahia — 700 m",
    "Musée Boucharouite — 800 m",
    "Aéroport Marrakech Menara — 6 km",
    "Transport — à la porte du riad",
    "Parking payant 24 h/24 — à la porte du riad",
  ].join("\n"),
  locationEn: [
    "Jemaa el-Fnaa — 5-minute walk",
    "Bahia Palace — 700 m",
    "Boucharouite Museum — 800 m",
    "Marrakech Menara Airport — 6 km",
    "Transport — at the riad door",
    "Paid parking, 24 hours — at the riad door",
  ].join("\n"),
  houseRulesFr: [
    "Petit-déjeuner inclus dans tous les tarifs",
    "Bébés accueillis gratuitement dans les grandes chambres",
    "Fumer est interdit à l'intérieur du riad ; la terrasse est prévue pour cela",
    "Transport et parking payant 24 h/24 à la porte du riad",
    "Le reste du séjour se règle en espèces à l'arrivée",
  ].join("\n"),
  locationEs: [
    "Jemaa el-Fnaa — 5 minutos a pie",
    "Palacio Bahia — 700 m",
    "Museo Boucharouite — 800 m",
    "Aeropuerto Marrakech Menara — 6 km",
    "Transporte — a la puerta del riad",
    "Aparcamiento de pago 24 h — a la puerta del riad",
  ].join("\n"),
  houseRulesEs: [
    "Desayuno incluido en todas las tarifas",
    "Bebés gratis en las habitaciones grandes",
    "Prohibido fumar dentro del riad; la terraza es el lugar para ello",
    "Transporte y aparcamiento de pago 24 h a la puerta del riad",
    "El resto de la estancia se paga en efectivo a la llegada",
  ].join("\n"),
  houseRulesEn: [
    "Breakfast is included in every rate",
    "Babies stay free of charge in the large rooms",
    "Smoking is forbidden inside the riad; the terrace is the place for it",
    "Transport and 24-hour paid parking at the riad door",
    "The balance of the stay is paid in cash on arrival",
  ].join("\n"),
  services: REAL_SERVICES,
};

export type RealGalleryItem = { key: string; category: string; altFr: string; altEn: string; altEs: string };

const gallerySet = (category: string, count: number, altFr: string, altEn: string, altEs: string): RealGalleryItem[] =>
  Array.from({ length: count }, (_, i) => ({
    key: `gallery/${category}-${String(i + 1).padStart(2, "0")}.webp`,
    category,
    altFr,
    altEn,
    altEs,
  }));

export const REAL_GALLERY: RealGalleryItem[] = [
  ...gallerySet("terrasse", 12, "La terrasse du riad Dar Banat", "The terrace at Riad Dar Banat", "La terraza del riad Dar Banat"),
  ...gallerySet("patio", 4, "Le patio du riad Dar Banat", "The patio at Riad Dar Banat", "El patio del riad Dar Banat"),
  ...gallerySet("hammam", 7, "Le hammam du riad Dar Banat", "The hammam at Riad Dar Banat", "El hammam del riad Dar Banat"),
  ...gallerySet("salons", 5, "Les salons du riad Dar Banat", "The lounges at Riad Dar Banat", "Los salones del riad Dar Banat"),
  ...gallerySet("petit-dejeuner", 2, "Petit-déjeuner marocain au riad Dar Banat", "Moroccan breakfast at Riad Dar Banat", "Desayuno marroquí en el riad Dar Banat"),
  ...gallerySet("cuisine", 2, "La cuisine du riad Dar Banat", "The kitchen at Riad Dar Banat", "La cocina del riad Dar Banat"),
  ...gallerySet("entree", 3, "L'entrée du riad Dar Banat", "The entrance of Riad Dar Banat", "La entrada del riad Dar Banat"),
  ...gallerySet("details", 2, "Détails du riad Dar Banat", "Details at Riad Dar Banat", "Detalles del riad Dar Banat"),
  // Life at the riad: people photos, shown with the house's agreement (owner request, 5 Dec 2026)
  { key: "gallery/restaurant-tagine.webp", category: "restaurant", altFr: "Tajine marocain poulet, olives vertes et citron confit", altEn: "Moroccan chicken tagine, green olives and preserved lemon", altEs: "Tajine marroquí de pollo, aceitunas verdes y limón confitado" },
  { key: "gallery/restaurant-couscous.webp", category: "restaurant", altFr: "Couscous royal aux légumes du marché", altEn: "Royal couscous with market vegetables", altEs: "Cuscús real con verduras del mercado" },
  { key: "gallery/restaurant-breakfast.webp", category: "restaurant", altFr: "Petit-déjeuner marocain : msemen, baghrir, miel et thé à la menthe", altEn: "Moroccan breakfast: msemen, baghrir, honey and mint tea", altEs: "Desayuno marroquí: msemen, baghrir, miel y té de menta" },
  { key: "gallery/restaurant-pastilla.webp", category: "restaurant", altFr: "Pastilla au poulet, amandes et cannelle", altEn: "Chicken pastilla, almonds and cinnamon", altEs: "Pastilla de pollo, almendras y canela" },
  { key: "gallery/restaurant-msemen.webp", category: "restaurant", altFr: "Msemen dorés servis avec du miel", altEn: "Golden msemen served with honey", altEs: "Msemen dorados servidos con miel" },
  { key: "gallery/restaurant-harira.webp", category: "restaurant", altFr: "Harira traditionnelle aux pois chiches et persil frais", altEn: "Traditional harira with chickpeas and fresh parsley", altEs: "Harira tradicional con garbanzos y perejil fresco" },
  { key: "gallery/restaurant-tea.webp", category: "restaurant", altFr: "Thé à la menthe versé de haut depuis la théière argentée", altEn: "Mint tea poured from high from the silver teapot", altEs: "Té de menta servido desde lo alto con la tetera plateada" },
  { key: "gallery/terrasse-13.webp", category: "terrasse", altFr: "Le jacuzzi de la terrasse la nuit, lumière verte et lanternes", altEn: "The terrace jacuzzi at night, green light and lanterns", altEs: "El jacuzzi de la terraza de noche, luz verde y faroles" },
  { key: "gallery/salons-06.webp", category: "salons", altFr: "Poterie verte sur le comptoir, salon marocain en arrière-plan", altEn: "Green pottery on the counter, Moroccan salon behind", altEs: "Cerámica verde en la barra, salón marroquí al fondo" },
  { key: "gallery/patio-06.webp", category: "patio", altFr: "La piscine du patio sous lumière bleue, pétales de rose", altEn: "The patio pool under blue light, rose petals", altEs: "La piscina del patio bajo luz azul, pétalos de rosa" },
  { key: "gallery/patio-07.webp", category: "patio", altFr: "La piscine du patio, pétales de rose sur l'eau verte", altEn: "The patio pool, rose petals on green water", altEs: "La piscina del patio, pétalos de rosa sobre el agua verde" },
  { key: "gallery/vie-du-riad-01.webp", category: "vie-du-riad", altFr: "Des voyageurs célèbrent un anniversaire au riad, drapeau marocain et gâteaux sur la table", altEn: "Guests celebrating a birthday at the riad, Moroccan flag and cakes on the table", altEs: "Huéspedes celebrando un cumpleaños en el riad, bandera marroquí y pasteles en la mesa" },
  { key: "gallery/vie-du-riad-02.webp", category: "vie-du-riad", altFr: "Un couple de voyageurs pose devant le drapeau marocain, table de fête dressée", altEn: "A couple of guests posing in front of the Moroccan flag, celebration table set", altEs: "Una pareja de huéspedes posando ante la bandera marroquí, mesa de celebración puesta" },
  { key: "gallery/vie-du-riad-03.webp", category: "vie-du-riad", altFr: "Trois voyageurs en chapeaux de paille Dar Banat près de la piscine, bendir à la main", altEn: "Three guests in Dar Banat straw hats by the pool, bendir in hand", altEs: "Tres huéspedes con sombreros de paja Dar Banat junto a la piscina, bendir en mano" },
  // Home photo journey (sticky horizontal cards): alt carries "Title|Description"
  { key: "gallery/strip-01.webp", category: "strip", altFr: "La terrasse|Le jacuzzi face au coucher de soleil sur la médina.", altEn: "The terrace|The jacuzzi facing the sunset over the medina.", altEs: "La terraza|El jacuzzi frente a la puesta de sol sobre la medina." },
  { key: "gallery/strip-02.webp", category: "strip", altFr: "Le thé|Versé de haut, comme il se doit, dans la cour.", altEn: "The tea|Poured from high, as it should be, in the courtyard.", altEs: "El té|Servido desde lo alto, como debe ser, en el patio." },
  { key: "gallery/strip-03.webp", category: "strip", altFr: "Le petit-déjeuner|Servi chaque matin, inclus dans chaque nuit.", altEn: "Breakfast|Served every morning, included in every night.", altEs: "El desayuno|Servido cada mañana, incluido en cada noche." },
  { key: "gallery/strip-04.webp", category: "strip", altFr: "Le hammam|Tadelakt chaud et lumière des bougies.", altEn: "The hammam|Warm tadelakt and candlelight.", altEs: "El hammam|Tadelakt cálido y luz de velas." },
  { key: "gallery/strip-05.webp", category: "strip", altFr: "Le salon|Banquettes basses et coussins brodés.", altEn: "The salon|Low benches and embroidered cushions.", altEs: "El salón|Banquetas bajas y cojines bordados." },
  { key: "gallery/strip-06.webp", category: "strip", altFr: "La nuit|Le jacuzzi sous les étoiles, la médina en contrebas.", altEn: "The night|The jacuzzi under the stars, the medina below.", altEs: "La noche|El jacuzzi bajo las estrellas, la medina abajo." },
  { key: "gallery/strip-07b.webp", category: "strip", altFr: "La cour|La piscine au cœur de la maison.", altEn: "The courtyard|The pool at the heart of the house.", altEs: "El patio|La piscina en el corazón de la casa." },
  { key: "gallery/strip-08b.webp", category: "strip", altFr: "La piscine|Pétales de rose sur l'eau verte, au pied de la porte.", altEn: "The pool|Rose petals on green water, at the foot of the door.", altEs: "La piscina|Pétalos de rosa sobre el agua verde, al pie de la puerta." },
  { key: "gallery/strip-09.webp", category: "strip", altFr: "Le bain|Pétales de rose et bougies, le rituel du hammam.", altEn: "The bath|Rose petals and candles, the hammam ritual.", altEs: "El baño|Pétalos de rosa y velas, el ritual del hammam." },
  // "In pictures" home grid: one photo per space, completed with AI to square frames
  { key: "gallery/pic-01.webp", category: "pictures", altFr: "Chambre Sara du riad Dar Banat", altEn: "Sara room at Riad Dar Banat", altEs: "Habitación Sara del riad Dar Banat" },
  { key: "gallery/pic-02.webp", category: "pictures", altFr: "Terrasse et jacuzzi du riad", altEn: "Terrace and jacuzzi at the riad", altEs: "Terraza y jacuzzi del riad" },
  { key: "gallery/pic-03.webp", category: "pictures", altFr: "Salon marocain du riad", altEn: "Moroccan salon at the riad", altEs: "Salón marroquí del riad" },
  { key: "gallery/pic-04.webp", category: "pictures", altFr: "Hammam du riad", altEn: "Hammam at the riad", altEs: "Hammam del riad" },
  { key: "gallery/pic-05.webp", category: "pictures", altFr: "Patio et bassin du riad", altEn: "Patio and pool at the riad", altEs: "Patio y piscina del riad" },
  { key: "gallery/pic-06.webp", category: "pictures", altFr: "Petit-déjeuner marocain au riad", altEn: "Moroccan breakfast at the riad", altEs: "Desayuno marroquí en el riad" },
  { key: "gallery/pic-07.webp", category: "pictures", altFr: "Jacuzzi de nuit sur la terrasse", altEn: "Night jacuzzi on the terrace", altEs: "Jacuzzi nocturno en la terraza" },
  { key: "gallery/pic-08.webp", category: "pictures", altFr: "Entrée et escalier aux lanternes", altEn: "Entrance and lantern staircase", altEs: "Entrada y escalera con faroles" },
  { key: "gallery/medina-jemaa.webp", category: "medina", altFr: "La médina et Jemaa el-Fnaa à quelques pas du riad", altEn: "The medina and Jemaa el-Fnaa a few steps from the riad", altEs: "La medina y Jemaa el-Fnaa a pocos pasos del riad" },
  { key: "gallery/patio-05.webp", category: "patio", altFr: "Le thé à la menthe versé de haut, djellaba et tarbouche, pâtisseries sur la table", altEn: "Mint tea poured from high, djellaba and fez, pastries on the table", altEs: "El té de menta servido desde lo alto, chilaba y tarbuch, dulces en la mesa" },
  { key: "gallery/petit-dejeuner-03.webp", category: "petit-dejeuner", altFr: "Le petit-déjeuner servi à table : msemen, jus d'orange et thé, sous les arches sculptées", altEn: "Breakfast served at the table: msemen, orange juice and tea, under the carved arches", altEs: "El desayuno servido en la mesa: msemen, zumo de naranja y té, bajo los arcos tallados" },
];
