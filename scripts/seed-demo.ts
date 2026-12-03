/**
 * Demo seed for local development: six rooms + gallery, FR and EN.
 * Photos are development placeholders (Wikimedia Commons riads) served from
 * public/media; in production the same keys live in R2 with the house's real photos.
 * Run: npm run db:seed
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

type RoomSeed = {
  slug: string;
  order: number;
  price: number;
  maxAdults: number;
  floor: number;
  sizeM2: number;
  amenities: string[];
  fr: { name: string; tagline: string; description: string; view: string; beds: string };
  en: { name: string; tagline: string; description: string; view: string; beds: string };
};

const base = ["tadelakt", "zellijShower", "privateBathroom", "heatedFloors", "wifi", "airConditioning", "safe", "hairdryer"];
const bedsFr = "Un lit king-size ou deux lits séparés, au choix";
const bedsEn = "One king-size bed or two separate beds, your choice";

const rooms: RoomSeed[] = [
  {
    slug: "patio", order: 1, price: 750, maxAdults: 2, floor: 0, sizeM2: 18,
    amenities: [...base, "courtyard"],
    fr: { name: "Chambre Patio", tagline: "La cour commence à votre porte.", description: "Au rez-de-chaussée, la porte s'ouvre sur la cour et le bruit de la fontaine. Le matin, le petit-déjeuner est à quelques pas, sur la terrasse.", view: "Vue cour", beds: bedsFr },
    en: { name: "Patio Room", tagline: "The courtyard begins at your door.", description: "On the ground floor, your door opens onto the courtyard and the sound of the fountain. In the morning, breakfast is a few steps away, on the terrace.", view: "Courtyard view", beds: bedsEn },
  },
  {
    slug: "zellij", order: 2, price: 850, maxAdults: 2, floor: 0, sizeM2: 20,
    amenities: [...base, "courtyard"],
    fr: { name: "Chambre Zellij", tagline: "Des carreaux verts, une lumière douce.", description: "Une chambre au rez-de-chaussée, murs en tadelakt et douche en zellige de Fès. Fraîche en été, chaude en hiver, toujours calme.", view: "Vue cour", beds: bedsFr },
    en: { name: "Zellij Room", tagline: "Green tiles, soft light.", description: "A ground-floor room with tadelakt walls and a Fes zellij shower. Cool in summer, warm in winter, quiet all year.", view: "Courtyard view", beds: bedsEn },
  },
  {
    slug: "rosette", order: 3, price: 1150, maxAdults: 2, floor: 1, sizeM2: 28,
    amenities: [...base, "balcony", "coffee"],
    fr: { name: "Suite Rosette", tagline: "Un balcon sur la cour, le thé du soir.", description: "Au premier étage, un balcon regarde la cour. On y prend le thé quand la lumière devient dorée, avant de descendre dîner.", view: "Vue cour", beds: bedsFr },
    en: { name: "Rosette Suite", tagline: "A balcony over the courtyard, evening tea.", description: "On the first floor, a balcony looks over the courtyard. Tea there as the light turns gold, then down to dinner.", view: "Courtyard view", beds: bedsEn },
  },
  {
    slug: "terrasse", order: 4, price: 1250, maxAdults: 2, floor: 1, sizeM2: 30,
    amenities: [...base, "terrace", "coffee"],
    fr: { name: "Suite Terrasse", tagline: "Le ciel de Marrakech, juste au-dessus.", description: "Une suite au premier étage avec sa terrasse privée. Le petit-déjeuner y arrive sur un plateau, face aux toits de la médina.", view: "Vue terrasse", beds: bedsFr },
    en: { name: "Terrace Suite", tagline: "The Marrakech sky, right above you.", description: "A first-floor suite with its own terrace. Breakfast arrives on a tray, facing the medina rooftops.", view: "Terrace view", beds: bedsEn },
  },
  {
    slug: "jasmin", order: 5, price: 950, maxAdults: 2, floor: 2, sizeM2: 22,
    amenities: [...base],
    fr: { name: "Chambre Jasmin", tagline: "En haut, l'air sent le jasmin.", description: "Au deuxième étage, près de la terrasse. Le soir, l'air y est plus frais et la maison devient très silencieuse.", view: "Vue médina", beds: bedsFr },
    en: { name: "Jasmine Room", tagline: "Up here, the air smells of jasmine.", description: "On the second floor, near the terrace. In the evening the air is cooler and the house goes very quiet.", view: "Medina view", beds: bedsEn },
  },
  {
    slug: "banat", order: 6, price: 1600, maxAdults: 3, floor: 2, sizeM2: 38,
    amenities: [...base, "terrace", "coffee"],
    fr: { name: "Suite Banat", tagline: "La plus grande chambre de la maison.", description: "La suite des filles : un salon, une terrasse privée et de la place pour trois. Le matin, la lumière traverse la pièce d'un bout à l'autre.", view: "Vue médina", beds: "Un lit king-size et un lit simple" },
    en: { name: "Banat Suite", tagline: "The largest room in the house.", description: "The daughters' suite: a sitting corner, a private terrace, room for three. In the morning, light crosses the room from end to end.", view: "Medina view", beds: "One king-size bed and one single bed" },
  },
];

const gallery = [
  { key: "gallery/courtyard-01.webp", category: "house", order: 1, altFr: "La cour et ses arcs", altEn: "The courtyard and its arches" },
  { key: "gallery/courtyard-02.webp", category: "house", order: 2, altFr: "Le bassin de la cour", altEn: "The courtyard pool" },
  { key: "gallery/terrace-01.webp", category: "terrace", order: 3, altFr: "La terrasse le matin", altEn: "The terrace in the morning" },
  { key: "gallery/house-01.webp", category: "house", order: 4, altFr: "Derrière la porte", altEn: "Behind the door" },
  { key: "gallery/details-01.webp", category: "details", order: 5, altFr: "Zellige et bois sculpté", altEn: "Zellij and carved wood" },
  { key: "gallery/courtyard-03.webp", category: "house", order: 6, altFr: "Le jardin de la cour", altEn: "The courtyard garden" },
];

async function main() {
  for (const r of rooms) {
    const images = [1, 2, 3].map((i) => `rooms/${r.slug}/0${i}.webp`);
    const room = await db.room.upsert({
      where: { slug: r.slug },
      update: {
        order: r.order, basePrice: r.price, currency: "MAD", maxAdults: r.maxAdults,
        floor: r.floor, sizeM2: r.sizeM2, breakfastIncluded: true, amenities: r.amenities,
        coverImage: images[0], images, active: true,
      },
      create: {
        slug: r.slug, order: r.order, basePrice: r.price, currency: "MAD", maxAdults: r.maxAdults,
        floor: r.floor, sizeM2: r.sizeM2, breakfastIncluded: true, amenities: r.amenities,
        coverImage: images[0], images, active: true,
      },
    });
    for (const locale of ["fr", "en"] as const) {
      const t = r[locale];
      await db.roomTranslation.upsert({
        where: { roomId_locale: { roomId: room.id, locale } },
        update: t,
        create: { roomId: room.id, locale, ...t },
      });
    }
    console.log(`room ${r.slug} ok`);
  }
  await db.galleryImage.deleteMany({});
  await db.galleryImage.createMany({ data: gallery });
  console.log(`gallery ${gallery.length} ok`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
