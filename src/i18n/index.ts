import type { Lang } from "../config/site";
import { sw } from "./sw";
import { en } from "./en";

export const langs: Lang[] = ["sw", "en"];
export const defaultLang: Lang = "sw";

export type PageKey = "home" | "about" | "stories" | "involved" | "contact" | "privacy";

/** Route paths per language. Swahili slugs per decision D-08 (to be confirmed). */
export const routes: Record<PageKey, Record<Lang, string>> = {
  home: { sw: "/sw/", en: "/en/" },
  about: { sw: "/sw/kuhusu/", en: "/en/about/" },
  stories: { sw: "/sw/hadithi/", en: "/en/stories/" },
  involved: { sw: "/sw/shiriki/", en: "/en/get-involved/" },
  contact: { sw: "/sw/mawasiliano/", en: "/en/contact/" },
  privacy: { sw: "/sw/faragha/", en: "/en/privacy/" },
};

export const storyPath = (lang: Lang, slug: string) => `${routes.stories[lang]}${slug}/`;

/** Stories from one place: /sw/hadithi/mahali/<place>/ and /en/stories/place/<place>/ */
const placeSegment: Record<Lang, string> = { sw: "mahali", en: "place" };
export const placePath = (lang: Lang, placeSlug: string) =>
  `${routes.stories[lang]}${placeSegment[lang]}/${placeSlug}/`;

/** Anchor on the story list that shows "the story you were reading is only in <lang>". */
export const onlyInAnchor = (storyLang: Lang) => `only-${storyLang}`;

const dict = { sw, en };
export type UIKey = keyof typeof sw;

export function t(lang: Lang, key: UIKey): string {
  return dict[lang][key] ?? dict.en[key];
}

export const other = (lang: Lang): Lang => (lang === "sw" ? "en" : "sw");

export const htmlLang: Record<Lang, string> = { sw: "sw-TZ", en: "en" };

export function formatDate(lang: Lang, iso: string, precision: "day" | "month" | "year" = "day"): string {
  const d = new Date(iso + "T12:00:00Z");
  const opts: Intl.DateTimeFormatOptions =
    precision === "year"
      ? { year: "numeric" }
      : precision === "month"
        ? { year: "numeric", month: "long" }
        : { year: "numeric", month: "long", day: "numeric" };
  return new Intl.DateTimeFormat(lang === "sw" ? "sw-TZ" : "en-GB", { ...opts, timeZone: "UTC" }).format(d);
}
