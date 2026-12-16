/** Pure rules for creating the other-language version of a document (no Studio imports, so it is unit-tested). */

export type Lang = "sw" | "en";
export type Doc = Record<string, unknown> & {
  _id: string;
  _type: string;
  language?: Lang;
  translationGroup?: string;
};
type ImageValue = { _type?: string; asset?: unknown; hotspot?: unknown; crop?: unknown; _key?: string };

/** Per type: fields copied as they are, and image fields whose photo (not text) is copied. */
export const COPY: Record<string, { fields: string[]; images: string[]; galleries: string[] }> = {
  story: {
    fields: ["date", "location", "sourcePostUrl", "beneficiaryNaming"],
    images: ["mainImage"],
    galleries: ["gallery"],
  },
  focusArea: { fields: ["order"], images: [], galleries: [] },
  timelineEvent: { fields: ["date", "datePrecision", "proofUrl"], images: [], galleries: [] },
  homePage: { fields: [], images: ["heroImage"], galleries: [] },
  aboutPage: { fields: [], images: ["founderImage"], galleries: [] },
  getInvolvedPage: { fields: [], images: [], galleries: [] },
  legalPage: { fields: ["key"], images: [], galleries: [] },
  siteNotice: { fields: ["active", "level", "from", "until", "linkUrl"], images: [], galleries: [] },
};

/** How the other-language version is found. */
export const MATCH: Record<string, "group" | "page" | "new"> = {
  story: "group",
  focusArea: "group",
  timelineEvent: "group",
  homePage: "page",
  aboutPage: "page",
  getInvolvedPage: "page",
  legalPage: "page",
  siteNotice: "new",
};

/** Keep the photo and its crop; drop alt text and caption (they are per language). */
const photoOnly = (img: ImageValue | undefined) =>
  img?.asset
    ? {
        _type: img._type ?? "image",
        asset: img.asset,
        ...(img.hotspot ? { hotspot: img.hotspot } : {}),
        ...(img.crop ? { crop: img.crop } : {}),
        ...(img._key ? { _key: img._key } : {}),
      }
    : undefined;

/** Build the new document's fields from the source (pure: tested without a Studio). */
export function translationDraft(source: Doc, target: Lang, focusAreaRef?: string): Record<string, unknown> {
  const rule = COPY[source._type];
  if (!rule) throw new Error(`No translation rule for ${source._type}`);
  const out: Record<string, unknown> = { _type: source._type, language: target };
  if (source.translationGroup) out.translationGroup = source.translationGroup;
  for (const f of rule.fields) if (source[f] !== undefined) out[f] = source[f];
  for (const f of rule.images) {
    const p = photoOnly(source[f] as ImageValue | undefined);
    if (p) out[f] = p;
  }
  for (const f of rule.galleries) {
    const list = ((source[f] as ImageValue[] | undefined) ?? []).map(photoOnly).filter(Boolean);
    if (list.length) out[f] = list;
  }
  if (focusAreaRef) out.focusArea = { _type: "reference", _ref: focusAreaRef };
  return out;
}
