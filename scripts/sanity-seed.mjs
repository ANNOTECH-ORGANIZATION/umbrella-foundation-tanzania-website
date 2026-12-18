/**
 * Turns the seed content (src/content-seed/seed.ts) into Sanity documents, so editors start
 * from the current texts instead of an empty Studio.
 *
 *   pnpm sanity-seed > seed.ndjson
 *   cd studio && pnpm exec sanity dataset import ../seed.ndjson production --missing
 *
 * Anything still marked placeholder is imported as a draft: it is not on the website until an
 * editor checks it and presses Publish (and a story also needs consent and an approver).
 * Focus areas, places, partners and finished pages are imported published. Partners stay
 * hidden on the site until "Written permission" is ticked.
 * `--missing` never overwrites a document that already exists in the dataset.
 */
import { pathToFileURL } from "node:url";
import { seedContent } from "../src/content-seed/seed.ts";
import { pageId } from "../studio/structure/pages.ts";

const LANGS = ["sw", "en"];

const slugify = (s) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const slug = (current) => ({ _type: "slug", current });
const ref = (id) => ({ _type: "reference", _ref: id });

/** Simple HTML from the seed (<p>, <h2>, <em>) to Portable Text blocks. */
export function toPortableText(html) {
  const blocks = [];
  for (const [, tag, inner] of (html ?? "").matchAll(/<(p|h2)>([\s\S]*?)<\/\1>/g)) {
    const n = blocks.length;
    const children = [];
    for (const [i, part] of inner.split(/(<em>[\s\S]*?<\/em>)/).entries()) {
      if (!part) continue;
      const em = part.startsWith("<em>");
      const text = part.replace(/<[^>]+>/g, "");
      children.push({ _type: "span", _key: `b${n}s${i}`, text, marks: em ? ["em"] : [] });
    }
    blocks.push({
      _type: "block",
      _key: `b${n}`,
      style: tag === "h2" ? "h2" : "normal",
      markDefs: [],
      children,
    });
  }
  return blocks;
}

const draft = (doc, isDraft) => (isDraft ? { ...doc, _id: `drafts.${doc._id}` } : doc);

/** All documents to import, in an order where every reference points to an earlier document. */
export function buildDocuments() {
  const docs = [];
  const content = Object.fromEntries(LANGS.map((l) => [l, seedContent(l)]));

  for (const lang of LANGS)
    for (const f of content[lang].focusAreas)
      docs.push({
        _id: `focusArea-${f.key}-${lang}`,
        _type: "focusArea",
        language: lang,
        translationGroup: f.key,
        title: f.title,
        slug: slug(f.slug),
        description: f.description,
        order: f.order,
      });

  // Stories: the seed gives the same list for each language; one document per language version.
  const stories = new Map();
  for (const lang of LANGS) for (const s of content[lang].stories) stories.set(`${s.lang}:${s.slug}`, s);

  const places = new Map();
  for (const s of stories.values()) {
    const id = `location-${slugify([s.place.region, s.place.district].filter(Boolean).join(" "))}`;
    if (!places.has(id))
      places.set(id, {
        _id: id,
        _type: "location",
        region: s.place.region,
        ...(s.place.district ? { district: s.place.district } : {}),
        slug: slug(id.replace(/^location-/, "")),
      });
    s._locationId = id;
  }
  docs.push(...places.values());

  for (const s of stories.values()) {
    const publishable = s.consentConfirmed && s.approvedBy && !s.placeholder;
    docs.push(
      draft(
        {
          _id: `story-${s.translationGroup}-${s.lang}`,
          _type: "story",
          language: s.lang,
          translationGroup: s.translationGroup,
          title: s.title,
          slug: slug(s.slug),
          date: s.date,
          focusArea: ref(`focusArea-${s.focusArea.key}-${s.lang}`),
          location: ref(s._locationId),
          summary: s.summary,
          whatWasDone: s.whatWasDone,
          fundedBy: s.fundedBy,
          outcome: s.outcome,
          body: toPortableText(s.bodyHtml),
          ...(s.sourcePostUrl ? { sourcePostUrl: s.sourcePostUrl } : {}),
          beneficiaryNaming: "firstName",
          consentConfirmed: !!s.consentConfirmed,
          ...(s.approvedBy ? { approvedBy: s.approvedBy, approvedOn: s.approvedOn } : {}),
        },
        !publishable,
      ),
    );
  }

  for (const lang of LANGS)
    content[lang].timeline.forEach((e, i) =>
      docs.push(
        draft(
          {
            _id: `timelineEvent-${i + 1}-${lang}`,
            _type: "timelineEvent",
            language: lang,
            translationGroup: `timeline-${i + 1}`,
            date: e.date,
            datePrecision: e.datePrecision,
            title: e.title,
            description: e.description,
            ...(e.proofUrl ? { proofUrl: e.proofUrl } : {}),
          },
          !!e.placeholder,
        ),
      ),
    );

  for (const lang of LANGS) {
    const c = content[lang];
    docs.push(
      draft(
        { _id: pageId("homePage", lang), _type: "homePage", language: lang, mission: c.home.mission },
        !!c.home.placeholder,
      ),
      draft(
        {
          _id: pageId("aboutPage", lang),
          _type: "aboutPage",
          language: lang,
          origin: toPortableText(c.about.originHtml),
          founderBio: c.about.founderBio,
          mission: c.about.mission,
          vision: c.about.vision,
        },
        !!c.about.placeholder,
      ),
      draft(
        {
          _id: pageId("getInvolvedPage", lang),
          _type: "getInvolvedPage",
          language: lang,
          donateIntro: c.involved.donateIntro,
          volunteerText: c.involved.volunteerText,
          partnerText: c.involved.partnerText,
          partnerBenefits: c.involved.partnerBenefits,
        },
        !!c.involved.placeholder,
      ),
      draft(
        {
          _id: pageId("legalPage", lang, "privacy"),
          _type: "legalPage",
          language: lang,
          key: "privacy",
          title: c.privacy.title,
          body: toPortableText(c.privacy.bodyHtml),
          ...(c.privacy.lastReviewed ? { lastReviewed: c.privacy.lastReviewed } : {}),
        },
        !!c.privacy.placeholder,
      ),
    );
  }

  for (const p of content.en.partners)
    docs.push({
      _id: `partner-${slugify(p.name)}`,
      _type: "partner",
      name: p.name,
      ...(p.url ? { url: p.url } : {}),
      permissionConfirmed: !!p.permissionConfirmed,
    });

  return docs;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  for (const d of buildDocuments()) process.stdout.write(JSON.stringify(d) + "\n");
}
