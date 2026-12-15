/**
 * Single entry point for page content. Reads from Sanity when PUBLIC_SANITY_PROJECT_ID
 * is set, otherwise from the local seed (src/content-seed). Pages never talk to Sanity
 * directly, so the source can change without touching templates.
 */
import { createClient } from "@sanity/client";
import { toHTML } from "@portabletext/to-html";
import type { Lang } from "../config/site";
import type { SiteContent, Story, Img } from "./types";
import { seedContent } from "../content-seed/seed";
import { langs } from "../i18n";
import { strict } from "./strict";

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID as string | undefined;
const dataset = (import.meta.env.PUBLIC_SANITY_DATASET as string | undefined) || "production";

export const contentSource: "sanity" | "seed" = projectId ? "sanity" : "seed";

const client = projectId
  ? createClient({ projectId, dataset, apiVersion: "2026-12-01", useCdn: false, perspective: "published" })
  : null;

// ---------- Sanity queries (published documents only) ----------

const imgProj = `{ "url": asset->url, alt, caption, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height }`;
const focusProj = `{ "lang": language, "key": translationGroup, "slug": slug.current, title, description, order }`;

const Q = {
  focusAreas: `*[_type == "focusArea" && language == $lang] | order(order asc) ${focusProj}`,
  stories: `*[_type == "story" && consentConfirmed == true && defined(approvedBy)] | order(date desc) {
    "lang": language, translationGroup, title, "slug": slug.current, date,
    "focusArea": focusArea-> ${focusProj},
    "place": location-> { "slug": slug.current, region, district },
    summary, whatWasDone, fundedBy, outcome, body,
    "mainImage": mainImage ${imgProj}, "gallery": gallery[] ${imgProj}, sourcePostUrl, consentConfirmed, approvedBy, approvedOn }`,
  timeline: `*[_type == "timelineEvent" && language == $lang] | order(date asc) { "lang": language, date, datePrecision, title, description, proofUrl }`,
  home: `*[_type == "homePage" && language == $lang][0] { mission, "heroImage": heroImage ${imgProj} }`,
  about: `*[_type == "aboutPage" && language == $lang][0] { origin, founderBio, "founderImage": founderImage ${imgProj}, mission, vision }`,
  involved: `*[_type == "getInvolvedPage" && language == $lang][0] { donateIntro, volunteerText, partnerText, partnerBenefits }`,
  privacy: `*[_type == "legalPage" && language == $lang && key == "privacy"][0] { title, body, lastReviewed }`,
  partners: `*[_type == "partner" && permissionConfirmed == true] | order(name asc) { name, url, "logo": logo ${imgProj}, permissionConfirmed }`,
  notice: `*[_type == "siteNotice" && language == $lang && active == true] | order(from desc)[0] { level, message, from, until, linkUrl, linkText }`,
  team: `*[_type == "teamMember" && consentToPublish == true] | order(order asc) { name, "role": role[$lang], "bio": bio[$lang], "photo": photo ${imgProj}, consentToPublish }`,
};

async function fromSanity(lang: Lang): Promise<SiteContent> {
  const c = client!;
  const params = { lang };
  const [focusAreas, rawStories, timeline, home, about, involved, privacy, partners, team, notice] =
    await Promise.all([
      c.fetch(Q.focusAreas, params),
      c.fetch(Q.stories),
      c.fetch(Q.timeline, params),
      c.fetch(Q.home, params),
      c.fetch(Q.about, params),
      c.fetch(Q.involved, params),
      c.fetch(Q.privacy, params),
      c.fetch(Q.partners),
      c.fetch(Q.team, params),
      c.fetch(Q.notice, params),
    ]);
  /* eslint-disable @typescript-eslint/no-explicit-any -- raw Sanity documents, shaped by the GROQ queries above */
  const stories: Story[] = rawStories.map((s: any) => ({
    ...s,
    bodyHtml: s.body ? toHTML(s.body) : "",
    mainImage: s.mainImage?.url ? s.mainImage : null,
    gallery: (s.gallery ?? []).filter((g: any) => g?.url),
  }));
  const img = (i: any): Img | null => (i?.url ? i : null);
  return {
    focusAreas,
    stories,
    timeline: timeline.map((e: any) => ({ ...e, proofUrl: e.proofUrl ?? null })),
    /* eslint-enable @typescript-eslint/no-explicit-any */
    home: { mission: home?.mission ?? "", heroImage: img(home?.heroImage) },
    about: {
      originHtml: about?.origin ? toHTML(about.origin) : "",
      founderBio: about?.founderBio ?? "",
      founderImage: img(about?.founderImage),
      mission: about?.mission ?? "",
      vision: about?.vision ?? "",
    },
    involved: {
      donateIntro: involved?.donateIntro ?? "",
      volunteerText: involved?.volunteerText ?? "",
      partnerText: involved?.partnerText ?? "",
      partnerBenefits: involved?.partnerBenefits ?? [],
    },
    privacy: {
      title: privacy?.title ?? "",
      bodyHtml: privacy?.body ? toHTML(privacy.body) : "",
      lastReviewed: privacy?.lastReviewed ?? null,
    },
    partners,
    team,
    notice: notice?.message
      ? {
          level: notice.level === "info" ? "info" : "warning",
          message: notice.message,
          from: notice.from,
          until: notice.until ?? null,
          linkUrl: notice.linkUrl ?? null,
          linkText: notice.linkText ?? null,
        }
      : null,
  };
}

// ---------- Public API (memoised per build) ----------

const cache = new Map<Lang, Promise<SiteContent>>();

export function getContent(lang: Lang): Promise<SiteContent> {
  if (!cache.has(lang)) cache.set(lang, client ? fromSanity(lang) : Promise.resolve(seedContent(lang)));
  return cache.get(lang)!;
}

/** All publishable stories in every language, newest first. */
export async function getAllStories(): Promise<Story[]> {
  const sets = await Promise.all(langs.map(getContent));
  // seed returns the same story list for each language; de-duplicate by lang+slug
  const seen = new Set<string>();
  return (
    sets
      .flatMap((c) => c.stories)
      // consented + approved stories always; seed placeholders only in non-strict (preview) builds
      .filter((s) => (s.consentConfirmed && !!s.approvedBy && !s.placeholder) || (!strict && s.placeholder))
      .filter((s) => (seen.has(s.lang + s.slug) ? false : (seen.add(s.lang + s.slug), true)))
      .sort((a, b) => b.date.localeCompare(a.date))
  );
}

export async function getStories(lang: Lang): Promise<Story[]> {
  return (await getAllStories()).filter((s) => s.lang === lang);
}

/** Stories that exist only in the other language (shown with a notice). */
export async function getOtherLangOnly(lang: Lang): Promise<Story[]> {
  const all = await getAllStories();
  const groups = new Set(all.filter((s) => s.lang === lang).map((s) => s.translationGroup));
  return all.filter((s) => s.lang !== lang && !groups.has(s.translationGroup));
}

/**
 * Up to `n` other stories for the end of a story page: same topic or same region first,
 * then the newest. Stories in the reader's language come before the other language.
 */
export async function getRelated(story: Story, n = 3): Promise<Story[]> {
  const all = (await getAllStories()).filter((s) => s.translationGroup !== story.translationGroup);
  // One version per story: prefer the reader's language.
  const byGroup = new Map<string, Story>();
  for (const s of all) {
    const seen = byGroup.get(s.translationGroup);
    if (!seen || (seen.lang !== story.lang && s.lang === story.lang)) byGroup.set(s.translationGroup, s);
  }
  const score = (s: Story) =>
    (s.focusArea.key === story.focusArea.key ? 2 : 0) +
    (regionSlug(s.place.region) === regionSlug(story.place.region) ? 1 : 0) +
    (s.lang === story.lang ? 0.5 : 0);
  return [...byGroup.values()]
    .sort((a, b) => score(b) - score(a) || b.date.localeCompare(a.date))
    .slice(0, n);
}

/** URL-safe slug for a region name: "Dar es Salaam" -> "dar-es-salaam". */
export const regionSlug = (region: string) =>
  region
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Regions that have at least one published story (any language), with the number of stories. */
export async function getPlaces(): Promise<{ slug: string; region: string; count: number }[]> {
  const all = await getAllStories();
  const byRegion = new Map<string, { region: string; groups: Set<string> }>();
  for (const s of all) {
    const key = regionSlug(s.place.region);
    const p = byRegion.get(key) ?? { region: s.place.region, groups: new Set<string>() };
    p.groups.add(s.translationGroup);
    byRegion.set(key, p);
  }
  return [...byRegion.entries()]
    .map(([slug, p]) => ({ slug, region: p.region, count: p.groups.size }))
    .sort((a, b) => b.count - a.count || a.region.localeCompare(b.region));
}

export async function getTranslation(story: Story): Promise<Story | undefined> {
  return (await getAllStories()).find(
    (s) => s.translationGroup === story.translationGroup && s.lang !== story.lang,
  );
}

/** Height for a given display width, keeping the photo's own shape (default 3:2). */
export const imgHeight = (img: Img, width: number) =>
  img.width && img.height ? Math.round((width * img.height) / img.width) : Math.round((width * 2) / 3);

/** Sanity image CDN: resize and convert to WebP (budget: 200 KB per image). */
export function imgUrl(img: Img, width: number): string {
  if (!img.url.includes("cdn.sanity.io")) return img.url;
  return `${img.url}?w=${width}&fm=webp&q=70&fit=max`;
}
