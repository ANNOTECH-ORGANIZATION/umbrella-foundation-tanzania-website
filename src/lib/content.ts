/**
 * Single entry point for page content. Reads what admins published in /admin/ (docs/12)
 * when CONTENT_TOKEN is set, otherwise the local seed (src/content-seed). Pages never talk
 * to the admin directly, so the source can change without touching templates.
 */
import type { Lang } from "../config/site";
import type { SiteContent, Story, Img, FocusArea, Place } from "./types";
import { seedContent } from "../content-seed/seed";
import { langs } from "../i18n";
import { strict } from "./strict";
import { richToHtml } from "./richtext";

const env = (k: string) => (import.meta.env[k] as string | undefined) ?? process.env[k];
const token = env("CONTENT_TOKEN");
const siteUrl = env("PUBLIC_SITE_URL") || "https://umbrellafoundation.or.tz";
const apiUrl = env("CONTENT_API_URL") || new URL("/api/content", siteUrl).toString();

export const contentSource: "admin" | "seed" = token ? "admin" : "seed";

// ---------- Published content from the admin (functions/api/content.ts) ----------

/* eslint-disable @typescript-eslint/no-explicit-any -- raw admin documents (functions/_lib/types.ts) */
type Item = { id: string; type: string; data: Record<string, any> };

let items: Promise<Item[] | null> | null = null;

/** All published items, fetched once per build. null = fall back to the seed (preview builds only). */
function adminItems(): Promise<Item[] | null> {
  items ??= (async () => {
    try {
      const res = await fetch(apiUrl, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { items: Item[] };
      return body.items;
    } catch (e) {
      const msg = `[content] could not read published content from ${apiUrl}: ${(e as Error).message}`;
      // The production build must never silently fall back to placeholder texts.
      if (strict) throw new Error(msg, { cause: e });
      console.warn(`${msg}. Using the seed content instead.`);
      return null;
    }
  })();
  return items;
}

const img = (i: any): Img | null =>
  i?.key
    ? {
        url: `/media/${i.key}`,
        alt: i.alt ?? "",
        ...(i.caption ? { caption: i.caption } : {}),
        ...(i.width && i.height ? { width: i.width, height: i.height } : {}),
      }
    : null;

const placeSlug = (region: string, district?: string) =>
  [region, district]
    .filter(Boolean)
    .join(" ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function fromItems(all: Item[], lang: Lang, seed: SiteContent): SiteContent {
  const of = (type: string): Record<string, any>[] =>
    all.filter((i) => i.type === type).map((i) => ({ ...i.data, _id: i.id }));
  const focus = (l: string): FocusArea[] =>
    of("focusArea")
      .filter((f) => f.language === l)
      .map((f) => ({
        lang: f.language,
        key: f.translationGroup,
        slug: f.slug,
        title: f.title,
        description: f.description ?? "",
        order: Number(f.order ?? 0),
      }))
      .sort((a, b) => a.order - b.order);
  const places = new Map<string, Place>(
    of("location").map((l) => [
      l._id,
      {
        slug: placeSlug(l.region, l.district),
        region: l.region,
        ...(l.district ? { district: l.district } : {}),
      },
    ]),
  );
  const fixed = (id: string) => all.find((i) => i.id === id)?.data;

  const stories: Story[] = of("story")
    .filter((s) => s.consentConfirmed === true && s.approvedBy)
    .map((s) => {
      const fa =
        focus(s.language).find((f) => f.key === s.focusArea) ??
        focus(s.language === "sw" ? "en" : "sw").find((f) => f.key === s.focusArea);
      const place = places.get(s.location);
      if (!fa || !place)
        throw new Error(`[content] story "${s.title}": its focus area or place is not published`);
      return {
        lang: s.language,
        translationGroup: s.translationGroup,
        title: s.title,
        slug: s.slug,
        date: s.date,
        focusArea: fa,
        place,
        summary: s.summary,
        whatWasDone: s.whatWasDone,
        fundedBy: s.fundedBy,
        outcome: s.outcome,
        bodyHtml: richToHtml(s.body),
        mainImage: img(s.mainImage),
        gallery: ((s.gallery ?? []) as any[]).map(img).filter((g): g is Img => !!g),
        sourcePostUrl: s.sourcePostUrl || null,
        consentConfirmed: true,
        approvedBy: s.approvedBy,
        approvedOn: s.approvedOn ?? "",
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const home = fixed(`homePage-${lang}`);
  const about = fixed(`aboutPage-${lang}`);
  const involved = fixed(`getInvolvedPage-${lang}`);
  const privacy = fixed(`legalPage-privacy-${lang}`);
  const today = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
  const notice = of("siteNotice")
    .filter(
      (n) => n.language === lang && n.active === true && n.from <= today && (!n.until || n.until >= today),
    )
    .sort((a, b) => String(b.from).localeCompare(String(a.from)))[0];

  return {
    focusAreas: focus(lang),
    stories,
    timeline: of("timelineEvent")
      .filter((e) => e.language === lang)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .map((e) => ({
        lang,
        date: e.date,
        datePrecision: e.datePrecision || "day",
        title: e.title,
        description: e.description ?? "",
        proofUrl: e.proofUrl || null,
      })),
    // A fixed page nobody has published yet keeps the agreed draft text (seed) so the site
    // never shows an empty page; strict builds still refuse any draft placeholder left in it.
    home: home ? { mission: home.mission ?? "", heroImage: img(home.heroImage) } : seed.home,
    about: about
      ? {
          originHtml: richToHtml(about.origin),
          founderBio: about.founderBio ?? "",
          founderImage: img(about.founderImage),
          mission: about.mission ?? "",
          vision: about.vision ?? "",
        }
      : seed.about,
    involved: involved
      ? {
          donateIntro: involved.donateIntro ?? "",
          volunteerText: involved.volunteerText ?? "",
          partnerText: involved.partnerText ?? "",
          partnerBenefits: involved.partnerBenefits ?? [],
        }
      : seed.involved,
    privacy: privacy
      ? {
          title: privacy.title ?? "",
          bodyHtml: richToHtml(privacy.body),
          lastReviewed: privacy.lastReviewed || null,
        }
      : seed.privacy,
    partners: of("partner")
      .filter((p) => p.permissionConfirmed === true)
      .sort((a, b) => String(a.name).localeCompare(String(b.name)))
      .map((p) => ({ name: p.name, url: p.url || null, logo: img(p.logo), permissionConfirmed: true })),
    team: of("teamMember")
      .filter((m) => m.consentToPublish === true)
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
      .map((m) => ({
        name: m.name,
        role: m[`role_${lang}`] ?? "",
        bio: m[`bio_${lang}`] ?? "",
        photo: img(m.photo),
        consentToPublish: true,
      })),
    notice: notice?.message
      ? {
          level: notice.level === "info" ? "info" : "warning",
          message: notice.message,
          from: notice.from,
          until: notice.until || null,
          linkUrl: notice.linkUrl || null,
          linkText: notice.linkText || null,
        }
      : null,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// ---------- Public API (memoised per build) ----------

const cache = new Map<Lang, Promise<SiteContent>>();

export function getContent(lang: Lang): Promise<SiteContent> {
  if (!cache.has(lang))
    cache.set(
      lang,
      token
        ? adminItems().then((all) => (all ? fromItems(all, lang, seedContent(lang)) : seedContent(lang)))
        : Promise.resolve(seedContent(lang)),
    );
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

/**
 * Photo address for a display width. Admin photos are stored twice (doc 12): at most 1600 px
 * wide and an 800 px copy; small displays get the copy (budget: 200 KB per image).
 */
export function imgUrl(img: Img, width: number): string {
  if (!img.url.startsWith("/media/") || width > 800) return img.url;
  return img.url.replace(/\.(jpg|png|webp)$/, "-800.$1");
}
