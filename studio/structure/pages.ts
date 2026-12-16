/**
 * Page documents are fixed: exactly one per language, with known IDs, so editors cannot
 * create a second home page by accident. Also: where each document appears on the website.
 * Pure data (no Studio imports): unit-tested from the site's test suite.
 */
export type Lang = "sw" | "en";
export const LANGS: Lang[] = ["sw", "en"];

export const PAGES = [
  { type: "homePage", title: "Home page / Mwanzo" },
  { type: "aboutPage", title: "About page / Kuhusu" },
  { type: "getInvolvedPage", title: "Get Involved page / Shiriki" },
  { type: "legalPage", title: "Privacy page / Faragha", key: "privacy" },
] as const;
export const PAGE_TYPES: string[] = PAGES.map((p) => p.type);

/** Fixed document ID, e.g. "homePage-sw" or "legalPage-privacy-en". */
export const pageId = (type: string, lang: Lang, key?: string) => [type, key, lang].filter(Boolean).join("-");
export const templateId = (type: string, lang: Lang) => `${type}-${lang}`;

/** Website paths. Must match src/i18n routes (checked by tests/studio-pages.test.ts). */
export const SITE_PATHS: Record<string, Record<Lang, string>> = {
  homePage: { sw: "/sw/", en: "/en/" },
  aboutPage: { sw: "/sw/kuhusu/", en: "/en/about/" },
  getInvolvedPage: { sw: "/sw/shiriki/", en: "/en/get-involved/" },
  legalPage: { sw: "/sw/faragha/", en: "/en/privacy/" },
  story: { sw: "/sw/hadithi/", en: "/en/stories/" },
};

/** Where a published document can be seen, or null if it has no page of its own. */
export function sitePath(doc: {
  _type: string;
  language?: string;
  slug?: { current?: string };
}): string | null {
  const lang = doc.language === "en" ? "en" : doc.language === "sw" ? "sw" : null;
  const base = SITE_PATHS[doc._type]?.[lang ?? "sw"];
  if (!lang || !base) return null;
  if (doc._type === "story") return doc.slug?.current ? `${base}${doc.slug.current}/` : null;
  return base;
}
