/**
 * Content types in the admin. One definition per type drives its form, how a posted form is
 * read, and the checks before Publish. Documents are flat JSON stored in D1 (`content` table).
 */
import { linkProblem } from "../../src/lib/links";

export type Lang = "sw" | "en";
export const LANGS: Lang[] = ["sw", "en"];

export interface Img {
  key: string;
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
  /** Size of the stored photo; Publish refuses one over MAX_PHOTO_BYTES. */
  bytes?: number;
}

export type Doc = Record<string, unknown> & { language?: Lang; translationGroup?: string };

type Opt = [value: string, label: string];

export type Field =
  | { name: string; label: string; kind: "text" | "url"; required?: boolean; max?: number; help?: string }
  | {
      name: string;
      label: string;
      kind: "textarea" | "rich";
      required?: boolean;
      max?: number;
      min?: number;
      help?: string;
    }
  | { name: string; label: string; kind: "date"; required?: boolean; help?: string; past?: boolean }
  | { name: string; label: string; kind: "number"; required?: boolean; help?: string }
  | { name: string; label: string; kind: "check"; help?: string }
  | {
      name: string;
      label: string;
      kind: "select";
      options: Opt[];
      required?: boolean;
      help?: string;
      radio?: boolean;
    }
  | {
      name: string;
      label: string;
      kind: "ref";
      to: "focusArea" | "location";
      required?: boolean;
      help?: string;
    }
  | { name: string; label: string; kind: "lines"; help?: string }
  | { name: string; label: string; kind: "image"; required?: boolean; help?: string }
  | { name: string; label: string; kind: "gallery"; max: number; help?: string }
  | { name: string; label: string; kind: "slug"; from: string; required?: boolean; help?: string };

export interface TypeDef {
  type: string;
  title: string;
  /** One document per language with a fixed id (Home, About, ...). */
  fixed?: boolean;
  /** Has sw and en versions linked by translationGroup. */
  translated?: boolean;
  fields: Field[];
  /** Shown in lists. */
  label: (d: Doc) => string;
  /** Extra checks before Publish (besides required fields). */
  check?: (d: Doc) => string[];
  /** Sort order of the list. */
  sort?: (a: Doc, b: Doc) => number;
  help?: string;
  /** Long forms: the fields in steps, [title, field names]. Every field must be in one step. */
  steps?: [title: string, fields: string[]][];
}

const LANG_OPTS: Opt[] = [
  ["sw", "Kiswahili"],
  ["en", "English"],
];
const language: Field = {
  name: "language",
  label: "Language / Lugha",
  kind: "select",
  options: LANG_OPTS,
  required: true,
  radio: true,
};

/** Today in Tanzania (UTC+3), as YYYY-MM-DD. */
export const todayTZ = (now = new Date()) =>
  new Date(now.getTime() + 3 * 3600_000).toISOString().slice(0, 10);

/** A photo the browser has shrunk is well under this; only an original uploaded without JavaScript can be over. */
export const MAX_PHOTO_BYTES = 600 * 1024;
const tooBig = (i: Img | null | undefined) => !!i?.bytes && i.bytes > MAX_PHOTO_BYTES;
const BIG =
  "is too large for phones: choose it again in an up-to-date browser, which makes it smaller automatically.";

const filled = (v: unknown) => typeof v === "string" && v.trim().length > 0;
const str = (v: unknown) => (typeof v === "string" ? v : "");
const byDateDesc = (a: Doc, b: Doc) => str(b.date).localeCompare(str(a.date));

export const TYPES: TypeDef[] = [
  {
    type: "story",
    title: "Stories / Hadithi",
    translated: true,
    help: "A story is shown on the website only after it is published, with written consent and an approver.",
    steps: [
      ["The facts / Taarifa", ["language", "title", "slug", "date", "focusArea", "location"]],
      ["What happened / Kilichotokea", ["summary", "whatWasDone", "fundedBy", "outcome", "body"]],
      ["Photos and post / Picha", ["mainImage", "gallery", "sourcePostUrl"]],
      [
        "Consent and approval / Ridhaa",
        ["beneficiaryNaming", "consentConfirmed", "consentNote", "approvedBy", "approvedOn"],
      ],
    ],
    label: (d) => `${str(d.title) || "(no title)"} · ${str(d.date)}`,
    sort: byDateDesc,
    fields: [
      language,
      { name: "title", label: "Title / Kichwa (up to 90 characters)", kind: "text", required: true, max: 90 },
      {
        name: "slug",
        label: "Web address / Anwani",
        kind: "slug",
        from: "title",
        required: true,
        help: "Made from the title. Change it only before the first publish.",
      },
      { name: "date", label: "Date of the activity / Tarehe", kind: "date", required: true, past: true },
      { name: "focusArea", label: "Focus area / Eneo la kazi", kind: "ref", to: "focusArea", required: true },
      { name: "location", label: "Place / Mahali", kind: "ref", to: "location", required: true },
      {
        name: "summary",
        label: "Summary, 1–2 sentences / Muhtasari",
        kind: "textarea",
        required: true,
        max: 200,
      },
      { name: "whatWasDone", label: "What was done / Kilichofanyika", kind: "textarea", required: true },
      { name: "fundedBy", label: "Who funded it / Aliyefadhili", kind: "text", required: true },
      {
        name: "outcome",
        label: "Outcome / Matokeo",
        kind: "textarea",
        required: true,
        help: "No money totals unless they match the foundation's records.",
      },
      { name: "mainImage", label: "Main photo / Picha kuu", kind: "image", required: true },
      { name: "body", label: "The story / Hadithi", kind: "rich" },
      { name: "gallery", label: "More photos / Picha zaidi (up to 6)", kind: "gallery", max: 6 },
      {
        name: "sourcePostUrl",
        label: "Original TikTok or Instagram post (full link)",
        kind: "url",
        help: "Open the post, tap Share → Copy link, and paste it here.",
      },
      {
        name: "beneficiaryNaming",
        label: "How people are named / Majina",
        kind: "select",
        radio: true,
        required: true,
        options: [
          ["firstName", "First name only / Jina la kwanza tu"],
          ["initials", "Initials / Herufi za mwanzo"],
          ["fullNameWithConsent", "Full name, with consent / Jina kamili kwa ridhaa"],
        ],
      },
      {
        name: "consentConfirmed",
        label:
          "Written consent is on file (parent or guardian for anyone under 18) / Ridhaa ya maandishi ipo",
        kind: "check",
      },
      { name: "consentNote", label: "Where the consent form is kept (never upload it)", kind: "text" },
      { name: "approvedBy", label: "Approved by / Imeidhinishwa na", kind: "text", required: true },
      { name: "approvedOn", label: "Approved on / Tarehe ya idhini", kind: "date", required: true },
    ],
    check: (d) => [
      ...(d.consentConfirmed === true
        ? []
        : ["Tick “Written consent is on file” only when the signed form is kept."]),
      ...(((d.gallery as Img[] | undefined) ?? []).filter((g) => str(g.alt).trim().length < 5).length
        ? ["Describe every extra photo (at least 5 characters)."]
        : []),
    ],
  },
  {
    type: "homePage",
    title: "Home page / Ukurasa wa mwanzo",
    fixed: true,
    label: (d) => `Home page (${d.language})`,
    fields: [
      { name: "mission", label: "Mission, one sentence / Dhamira", kind: "textarea", required: true },
      { name: "heroImage", label: "Top photo / Picha ya juu", kind: "image" },
    ],
  },
  {
    type: "aboutPage",
    title: "About page / Kuhusu",
    fixed: true,
    label: (d) => `About page (${d.language})`,
    fields: [
      { name: "origin", label: "How it started / Ilivyoanza", kind: "rich" },
      { name: "founderBio", label: "About the founder / Kuhusu mwanzilishi", kind: "textarea" },
      { name: "founderImage", label: "Founder photo / Picha ya mwanzilishi", kind: "image" },
      { name: "mission", label: "Mission / Dhamira", kind: "textarea" },
      { name: "vision", label: "Vision / Maono", kind: "textarea" },
    ],
  },
  {
    type: "getInvolvedPage",
    title: "Get Involved page / Shiriki",
    fixed: true,
    label: (d) => `Get Involved page (${d.language})`,
    fields: [
      { name: "donateIntro", label: "Donate: introduction / Changia: utangulizi", kind: "textarea" },
      { name: "volunteerText", label: "Volunteers / Wajitolea", kind: "textarea" },
      { name: "partnerText", label: "Partners / Washirika", kind: "textarea" },
      { name: "partnerBenefits", label: "What partners receive, one per line", kind: "lines" },
    ],
  },
  {
    type: "legalPage",
    title: "Privacy page / Faragha",
    fixed: true,
    label: (d) => `Privacy page (${d.language})`,
    fields: [
      { name: "title", label: "Title / Kichwa", kind: "text", required: true },
      { name: "body", label: "Text / Maandishi", kind: "rich", required: true },
      { name: "lastReviewed", label: "Last reviewed on", kind: "date" },
      { name: "reviewedBy", label: "Reviewed by", kind: "text" },
    ],
  },
  {
    type: "siteNotice",
    title: "Site notice / Tangazo",
    help: "A banner on every page, e.g. a warning about a fake account. Make one per language.",
    label: (d) => `${d.active ? "Shown" : "Hidden"} · ${str(d.message).slice(0, 60)}`,
    sort: (a, b) => str(b.from).localeCompare(str(a.from)),
    fields: [
      language,
      { name: "active", label: "Show on the website / Onyesha kwenye tovuti", kind: "check" },
      {
        name: "level",
        label: "Type / Aina",
        kind: "select",
        radio: true,
        required: true,
        options: [
          ["warning", "Warning (yellow): fraud, fake accounts"],
          ["info", "Information (blue)"],
        ],
      },
      {
        name: "message",
        label: "Message, 1–2 short sentences / Ujumbe",
        kind: "textarea",
        required: true,
        min: 10,
        max: 280,
      },
      { name: "from", label: "Show from (the date printed on the notice)", kind: "date", required: true },
      {
        name: "until",
        label: "Show until (optional)",
        kind: "date",
        help: "Leave empty to show it until you untick “Show on the website”.",
      },
      { name: "linkUrl", label: "Link (optional)", kind: "url" },
      { name: "linkText", label: "Link text (optional)", kind: "text" },
    ],
    check: (d) =>
      filled(d.until) && filled(d.from) && str(d.until) < str(d.from)
        ? ["The end date is before the start date."]
        : [],
  },
  {
    type: "timelineEvent",
    title: "Timeline / Historia",
    translated: true,
    label: (d) => `${str(d.date)} · ${str(d.title)}`,
    sort: (a, b) => str(a.date).localeCompare(str(b.date)),
    fields: [
      language,
      { name: "date", label: "Date / Tarehe", kind: "date", required: true },
      {
        name: "datePrecision",
        label: "Show the date as",
        kind: "select",
        radio: true,
        options: [
          ["day", "Day (13 Nov 2026)"],
          ["month", "Month (Nov 2026)"],
          ["year", "Year (2026)"],
        ],
      },
      { name: "title", label: "Title / Kichwa", kind: "text", required: true },
      { name: "description", label: "Description / Maelezo", kind: "textarea" },
      { name: "proofUrl", label: "Proof link (optional): one post or document", kind: "url" },
    ],
  },
  {
    type: "focusArea",
    title: "Focus areas / Maeneo ya kazi",
    translated: true,
    label: (d) => `${str(d.order)}. ${str(d.title)}`,
    sort: (a, b) => Number(a.order ?? 0) - Number(b.order ?? 0),
    fields: [
      language,
      { name: "title", label: "Title / Kichwa", kind: "text", required: true },
      { name: "slug", label: "Web address / Anwani", kind: "slug", from: "title", required: true },
      { name: "description", label: "Description / Maelezo", kind: "textarea" },
      { name: "order", label: "Order on the page (1, 2, 3)", kind: "number", required: true },
    ],
  },
  {
    type: "location",
    title: "Places / Mahali",
    label: (d) => [str(d.region), str(d.district)].filter(Boolean).join(", "),
    sort: (a, b) => str(a.region).localeCompare(str(b.region)),
    fields: [
      { name: "region", label: "Region / Mkoa", kind: "text", required: true },
      { name: "district", label: "District / Wilaya (optional)", kind: "text" },
    ],
  },
  {
    type: "teamMember",
    title: "Team / Timu",
    label: (d) => str(d.name),
    sort: (a, b) => Number(a.order ?? 0) - Number(b.order ?? 0),
    fields: [
      { name: "name", label: "Name / Jina", kind: "text", required: true },
      { name: "role_sw", label: "Role in Kiswahili / Wadhifa", kind: "text" },
      { name: "role_en", label: "Role in English", kind: "text" },
      { name: "bio_sw", label: "Short bio in Kiswahili", kind: "textarea" },
      { name: "bio_en", label: "Short bio in English", kind: "textarea" },
      { name: "photo", label: "Photo / Picha", kind: "image" },
      {
        name: "consentToPublish",
        label: "Agreed to be shown on the website / Amekubali kuonyeshwa",
        kind: "check",
      },
      { name: "order", label: "Order on the page", kind: "number" },
    ],
  },
  {
    type: "partner",
    title: "Partners / Washirika",
    label: (d) => str(d.name),
    sort: (a, b) => str(a.name).localeCompare(str(b.name)),
    fields: [
      { name: "name", label: "Name / Jina", kind: "text", required: true },
      { name: "url", label: "Website (optional)", kind: "url" },
      { name: "logo", label: "Logo", kind: "image" },
      {
        name: "permissionConfirmed",
        label: "Written permission to show the name and logo / Ruhusa ya maandishi",
        kind: "check",
      },
      { name: "since", label: "Partner since", kind: "date" },
    ],
  },
];

export const typeDef = (type: string) => TYPES.find((t) => t.type === type);

/** "Haji returns to university!" -> "haji-returns-to-university" */
export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

/** Everything that stops a document from being published, in plain words. Empty = ready. */
export function publishProblems(def: TypeDef, d: Doc, today = todayTZ()): string[] {
  const out: string[] = [];
  for (const f of def.fields) {
    const v = d[f.name];
    const name = f.label.split(" / ")[0]!.replace(/\s*\(.*\)$/, "");
    const missing =
      f.kind === "image"
        ? !(v as Img | null)?.key
        : f.kind === "number"
          ? v === null || v === undefined || v === ""
          : f.kind === "check" || f.kind === "gallery" || f.kind === "lines"
            ? false
            : !filled(v);
    if ("required" in f && f.required && missing) {
      out.push(`${name}: required.`);
      continue;
    }
    if (missing) continue;
    if ((f.kind === "text" || f.kind === "textarea" || f.kind === "rich") && f.max && str(v).length > f.max)
      out.push(`${name}: at most ${f.max} characters (now ${str(v).length}).`);
    if ((f.kind === "textarea" || f.kind === "rich") && f.min && str(v).trim().length < f.min)
      out.push(`${name}: at least ${f.min} characters.`);
    if (f.kind === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(str(v))) out.push(`${name}: not a date.`);
    if (f.kind === "date" && f.past && str(v) > today)
      out.push(`${name}: the date is in the future; use the day it happened.`);
    if (f.kind === "image" && str((v as Img).alt).trim().length < 5)
      out.push(`${name}: describe the photo for someone who cannot see it (alt text).`);
    if (f.kind === "image" && tooBig(v as Img)) out.push(`${name} ${BIG}`);
    if (f.kind === "gallery" && ((v as Img[] | undefined) ?? []).some(tooBig))
      out.push(`${name}: a photo ${BIG}`);
    if (f.kind === "url") {
      if (!/^https:\/\/[^\s]+$/.test(str(v))) out.push(`${name}: must be a full link starting with https://`);
      else if (["sourcePostUrl", "proofUrl"].includes(f.name)) {
        const p = linkProblem(str(v));
        if (p) out.push(`${name}: ${p}`);
      }
    }
  }
  return [...out, ...(def.check?.(d) ?? [])];
}
