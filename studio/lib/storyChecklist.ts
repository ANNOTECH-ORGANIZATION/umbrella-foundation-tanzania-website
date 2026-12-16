/**
 * "Ready to publish?" checklist for a story: the same rules as the schema and the website,
 * written for the editor (docs/09). Plain module, tested in tests/studio-checklist.test.ts.
 */
import { linkProblem } from "./links";

export interface StoryDraft {
  title?: string;
  slug?: { current?: string };
  date?: string;
  focusArea?: { _ref?: string };
  location?: { _ref?: string };
  summary?: string;
  whatWasDone?: string;
  fundedBy?: string;
  outcome?: string;
  mainImage?: { asset?: { _ref?: string }; alt?: string };
  gallery?: { asset?: { _ref?: string }; alt?: string }[];
  sourcePostUrl?: string;
  consentConfirmed?: boolean;
  approvedBy?: string;
  approvedOn?: string;
}

export interface Check {
  ok: boolean;
  label: string;
  /** What to do when it is not ok. */
  fix: string;
  /** Publishing is blocked until it is ok (the others are advice). */
  required: boolean;
}

const filled = (s?: string) => !!s && s.trim().length > 0;
/** Alt text: at least 5 characters, as in the schema (studio/schemaTypes/shared.ts). */
const described = (s?: string) => !!s && s.trim().length >= 5;

/** Today in Tanzania (UTC+3), as YYYY-MM-DD. */
export const todayTZ = (now = new Date()) =>
  new Date(now.getTime() + 3 * 3600_000).toISOString().slice(0, 10);

export function storyChecklist(d: StoryDraft, today = todayTZ()): Check[] {
  const gallery = d.gallery ?? [];
  const link = linkProblem(d.sourcePostUrl);
  return [
    {
      ok: filled(d.title) && d.title!.length <= 90,
      label: "Title (up to 90 characters)",
      fix: filled(d.title) ? "Shorten the title." : "Write a title.",
      required: true,
    },
    {
      ok: filled(d.slug?.current),
      label: "Web address (slug)",
      fix: "Press Generate next to Slug.",
      required: true,
    },
    {
      ok: filled(d.date) && d.date! <= today,
      label: "Date of the activity",
      fix: filled(d.date)
        ? "The date is in the future: use the day it happened."
        : "Add the date it happened.",
      required: true,
    },
    { ok: !!d.focusArea?._ref, label: "Focus area", fix: "Choose a focus area.", required: true },
    { ok: !!d.location?._ref, label: "Place", fix: "Choose the place.", required: true },
    {
      ok: filled(d.summary) && d.summary!.length <= 200,
      label: "Summary (1–2 sentences, up to 200 characters)",
      fix: filled(d.summary) ? "Shorten the summary." : "Write a short summary.",
      required: true,
    },
    {
      ok: filled(d.whatWasDone) && filled(d.fundedBy) && filled(d.outcome),
      label: "Fact box: what was done, who funded it, outcome",
      fix: "Fill in all three facts.",
      required: true,
    },
    {
      ok: !!d.mainImage?.asset?._ref && described(d.mainImage.alt),
      label: "Main photo with a description (alt text)",
      fix: d.mainImage?.asset?._ref
        ? "Describe the photo for someone who cannot see it."
        : "Add the main photo.",
      required: true,
    },
    {
      ok: gallery.every((g) => described(g.alt)),
      label: "Every extra photo has a description",
      fix: "Describe each photo in the gallery.",
      required: true,
    },
    {
      // Optional, but a wrong link blocks (the schema refuses it, and the site would drop it).
      ok: filled(d.sourcePostUrl) && !link,
      label: "Link to the original post",
      fix: link ?? "Optional: link the TikTok or Instagram post so visitors can watch it.",
      required: filled(d.sourcePostUrl),
    },
    {
      ok: d.consentConfirmed === true,
      label: "Written consent is on file",
      fix: "Tick it only when the signed consent form is kept (parent or guardian for anyone under 18).",
      required: true,
    },
    {
      ok: filled(d.approvedBy) && filled(d.approvedOn),
      label: "Approved by and approved on",
      fix: "Ask the story approver, then fill in their name and the date.",
      required: true,
    },
  ];
}

export const readyToPublish = (checks: Check[]) => checks.every((c) => c.ok || !c.required);

export interface Version {
  _id: string;
  title?: string;
  language?: string;
}

/**
 * The other language's version of a story, as the "Ready to publish?" tab reports it. Advice
 * only: a story may stay in one language (the website then shows a banner, doc 03).
 * `found` holds every document in the same translation group in the other language, drafts
 * included (their IDs start with "drafts.").
 */
export function otherVersion(lang: string | undefined, found: Version[]) {
  const otherLang = lang === "en" ? "sw" : "en";
  const name = otherLang === "en" ? "English" : "Kiswahili";
  const published = found.find((v) => !v._id.startsWith("drafts."));
  const draft = found.find((v) => v._id.startsWith("drafts."));
  if (published)
    return { state: "published" as const, name, id: published._id, text: `${name} version is published.` };
  if (draft)
    return {
      state: "draft" as const,
      name,
      id: draft._id.replace(/^drafts\./, ""),
      text: `${name} version is a draft: publish it too, or visitors to the ${name} site will not see this story.`,
    };
  return {
    state: "missing" as const,
    name,
    id: null,
    text: `No ${name} version yet. Use "Create ${name} version" in the document menu (⋯), or leave it: the ${name} site will say this story is only in ${otherLang === "en" ? "Kiswahili" : "English"}.`,
  };
}
