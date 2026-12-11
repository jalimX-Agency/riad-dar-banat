import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

/**
 * Site-wide content lives in the database (SiteSettings, single row) and is
 * edited from the admin dashboard — no business data in code. These defaults
 * only apply until the row exists (fresh database before the first import).
 */

export type ServiceItem = { icon: string; fr: string; en: string; es?: string };

/** A real guest review, copied by the owner (name as the guest signed, origin such as "France"). */
export type ReviewItem = { name: string; origin: string; text: string };

export type SiteSettingsData = {
  depositRate: number;
  checkInTime: string;
  checkOutTime: string;
  phone: string;
  phone2: string;
  notifyEmail: string;
  bookingUrl: string;
  whatsapp: string;
  email: string;
  addressFr: string;
  addressEn: string;
  addressEs: string;
  heroVideoKey: string | null;
  heroPosterKey: string | null;
  locationFr: string;
  locationEn: string;
  locationEs: string;
  houseRulesFr: string;
  houseRulesEn: string;
  houseRulesEs: string;
  services: ServiceItem[];
  bankName: string;
  bankHolder: string;
  bankIban: string;
  bankSwift: string;
  depositNoteFr: string;
  depositNoteEn: string;
  depositNoteEs: string;
  depositDeadlineHours: number;
  reviewScore: string;
  reviewCount: number;
  reviews: ReviewItem[];
};

export const SETTINGS_TAG = "site-settings";

export const DEFAULT_SETTINGS: SiteSettingsData = {
  depositRate: 0.2,
  checkInTime: "13:00",
  checkOutTime: "12:00",
  phone: "",
  phone2: "",
  notifyEmail: "",
  bookingUrl: "",
  whatsapp: "",
  email: "info@riaddarbanat.com",
  addressFr: "Médina, Marrakech",
  addressEn: "Medina, Marrakech",
  addressEs: "Medina, Marrakech",
  heroVideoKey: null,
  heroPosterKey: null,
  locationFr: "",
  locationEn: "",
  locationEs: "",
  houseRulesFr: "",
  houseRulesEn: "",
  houseRulesEs: "",
  services: [],
  bankName: "",
  bankHolder: "",
  bankIban: "",
  bankSwift: "",
  depositNoteFr: "",
  depositNoteEn: "",
  depositNoteEs: "",
  depositDeadlineHours: 0,
  reviewScore: "",
  reviewCount: 0,
  reviews: [],
};

function parseServices(value: unknown): ServiceItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Record<string, unknown> => typeof v === "object" && v !== null)
    .map((v) => ({
      icon: typeof v.icon === "string" ? v.icon : "sparkles",
      fr: typeof v.fr === "string" ? v.fr : "",
      en: typeof v.en === "string" ? v.en : "",
      es: typeof v.es === "string" ? v.es : "",
    }))
    .filter((s) => s.fr || s.en);
}

function parseReviews(value: unknown): ReviewItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Record<string, unknown> => typeof v === "object" && v !== null)
    .map((v) => ({
      name: typeof v.name === "string" ? v.name : "",
      origin: typeof v.origin === "string" ? v.origin : "",
      text: typeof v.text === "string" ? v.text : "",
    }))
    .filter((r) => r.text && r.name);
}

async function loadSettings(): Promise<SiteSettingsData> {
  try {
    const row = await db.siteSettings.findUnique({ where: { id: 1 } });
    if (!row) return DEFAULT_SETTINGS;
    return {
      depositRate: row.depositRate,
      checkInTime: row.checkInTime,
      checkOutTime: row.checkOutTime,
      phone: row.phone,
      phone2: (row as { phone2?: string }).phone2 ?? "",
      notifyEmail: (row as { notifyEmail?: string }).notifyEmail ?? "",
      bookingUrl: (row as { bookingUrl?: string }).bookingUrl ?? "",
      whatsapp: row.whatsapp,
      email: row.email,
      addressFr: row.addressFr,
      addressEn: row.addressEn,
      addressEs: row.addressEs,
      heroVideoKey: row.heroVideoKey,
      heroPosterKey: row.heroPosterKey,
      locationFr: row.locationFr,
      locationEn: row.locationEn,
      locationEs: row.locationEs,
      houseRulesFr: row.houseRulesFr,
      houseRulesEn: row.houseRulesEn,
      houseRulesEs: row.houseRulesEs,
      services: parseServices(row.services),
      bankName: (row as { bankName?: string }).bankName ?? "",
      bankHolder: (row as { bankHolder?: string }).bankHolder ?? "",
      bankIban: (row as { bankIban?: string }).bankIban ?? "",
      bankSwift: (row as { bankSwift?: string }).bankSwift ?? "",
      depositNoteFr: (row as { depositNoteFr?: string }).depositNoteFr ?? "",
      depositNoteEn: (row as { depositNoteEn?: string }).depositNoteEn ?? "",
      depositNoteEs: (row as { depositNoteEs?: string }).depositNoteEs ?? "",
      depositDeadlineHours: (row as { depositDeadlineHours?: number }).depositDeadlineHours ?? 0,
      reviewScore: row.reviewScore ?? "",
      reviewCount: row.reviewCount ?? 0,
      reviews: parseReviews(row.reviews),
    };
  } catch {
    // Table may not exist yet on a brand-new database; defaults keep pages up.
    return DEFAULT_SETTINGS;
  }
}

export const getSettings = unstable_cache(loadSettings, ["site-settings-v9"], { tags: [SETTINGS_TAG] });

export function houseRules(settings: SiteSettingsData, locale: string): string[] {
  const raw = locale === "en" ? settings.houseRulesEn : locale === "es" ? settings.houseRulesEs || settings.houseRulesFr : settings.houseRulesFr;
  return raw.split("\n").map((s) => s.trim()).filter(Boolean);
}
