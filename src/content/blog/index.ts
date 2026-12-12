/**
 * The journal (blog). Each post lives in this folder, written in the three site languages.
 * A post is plain data: the page draws headings, paragraphs, lists and sources from it.
 * Facts about the riad must match the admin; facts about Marrakech carry a source.
 */
import { whatIsARiad } from "./what-is-a-riad";

export type Block = { h2: string } | { p: string } | { ul: string[] };
export type PostText = {
  title: string;
  description: string;
  /** one or two sentences that answer the title straight away */
  answer: string;
  body: Block[];
  coverAlt: string;
};
export type Post = {
  slug: string;
  /** ISO date */
  published: string;
  updated?: string;
  /** R2 key of the cover photo */
  cover: string;
  sources: { label: string; url: string }[];
  fr: PostText;
  en: PostText;
  es: PostText;
};

const POSTS: Post[] = [whatIsARiad];

export type LocalPost = PostText & Omit<Post, "fr" | "en" | "es"> & { minutes: number };

const words = (t: PostText) =>
  [t.answer, ...t.body.map((b) => ("h2" in b ? b.h2 : "p" in b ? b.p : b.ul.join(" ")))].join(" ").split(/\s+/).length;

const localize = (p: Post, locale: string): LocalPost => {
  const text = locale === "en" ? p.en : locale === "es" ? p.es : p.fr;
  const { fr: _fr, en: _en, es: _es, ...rest } = p;
  void _fr;
  void _en;
  void _es;
  return { ...rest, ...text, minutes: Math.max(1, Math.round(words(text) / 220)) };
};

/** newest first */
export const getPosts = (locale: string) =>
  [...POSTS].sort((a, b) => b.published.localeCompare(a.published)).map((p) => localize(p, locale));

export const getPost = (slug: string, locale: string) => {
  const p = POSTS.find((x) => x.slug === slug);
  return p ? localize(p, locale) : null;
};

export const postSlugs = () => POSTS.map((p) => p.slug);

export const longDate = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
