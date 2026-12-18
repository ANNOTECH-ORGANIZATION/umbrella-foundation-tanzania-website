/**
 * Loads the texts the website shows today (src/content-seed) into the admin's database, so
 * admins start from them. Anything still marked placeholder is saved but not published:
 * it is not on the website until an admin checks it and presses Publish.
 *
 *   pnpm admin:seed            prints SQL to paste in Cloudflare → D1 → umbrella-admin → Console
 *   pnpm admin:seed --local    loads it into the local test database
 *
 * Existing items are never overwritten (INSERT OR IGNORE), so running it twice is safe.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { seedContent } from "../src/content-seed/seed.ts";
import { htmlToRich } from "../src/lib/richtext.ts";

const LANGS = ["sw", "en"];
const slugify = (s) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** [{ id, type, data, publish }] in the admin's document shape (functions/_lib/types.ts). */
export function buildRows() {
  const rows = [];
  const add = (id, type, data, publish) => rows.push({ id, type, data, publish });
  const content = Object.fromEntries(LANGS.map((l) => [l, seedContent(l)]));

  for (const lang of LANGS)
    for (const f of content[lang].focusAreas)
      add(
        `focusArea-${f.key}-${lang}`,
        "focusArea",
        {
          language: lang,
          translationGroup: f.key,
          title: f.title,
          slug: f.slug,
          description: f.description,
          order: f.order,
        },
        true,
      );

  const stories = new Map();
  for (const lang of LANGS) for (const s of content[lang].stories) stories.set(`${s.lang}:${s.slug}`, s);
  const placeId = (p) => `location-${slugify([p.region, p.district].filter(Boolean).join(" "))}`;
  const places = new Map();
  for (const s of stories.values()) places.set(placeId(s.place), s.place);
  for (const [id, p] of places)
    add(id, "location", { region: p.region, ...(p.district ? { district: p.district } : {}) }, true);

  for (const s of stories.values())
    add(
      `story-${s.translationGroup}-${s.lang}`,
      "story",
      {
        language: s.lang,
        translationGroup: s.translationGroup,
        title: s.title,
        slug: s.slug,
        date: s.date,
        focusArea: s.focusArea.key,
        location: placeId(s.place),
        summary: s.summary,
        whatWasDone: s.whatWasDone,
        fundedBy: s.fundedBy,
        outcome: s.outcome,
        mainImage: null,
        body: htmlToRich(s.bodyHtml),
        gallery: [],
        sourcePostUrl: s.sourcePostUrl ?? "",
        beneficiaryNaming: "firstName",
        consentConfirmed: !!s.consentConfirmed,
        consentNote: "",
        approvedBy: s.approvedBy ?? "",
        approvedOn: s.approvedOn ?? "",
      },
      !!(s.consentConfirmed && s.approvedBy && !s.placeholder),
    );

  for (const lang of LANGS)
    content[lang].timeline.forEach((e, i) =>
      add(
        `timelineEvent-timeline-${i + 1}-${lang}`,
        "timelineEvent",
        {
          language: lang,
          translationGroup: `timeline-${i + 1}`,
          date: e.date,
          datePrecision: e.datePrecision,
          title: e.title,
          description: e.description,
          proofUrl: e.proofUrl ?? "",
        },
        !e.placeholder,
      ),
    );

  for (const lang of LANGS) {
    const c = content[lang];
    add(
      `homePage-${lang}`,
      "homePage",
      { language: lang, mission: c.home.mission, heroImage: null },
      !c.home.placeholder,
    );
    add(
      `aboutPage-${lang}`,
      "aboutPage",
      {
        language: lang,
        origin: htmlToRich(c.about.originHtml),
        founderBio: c.about.founderBio,
        founderImage: null,
        mission: c.about.mission,
        vision: c.about.vision,
      },
      !c.about.placeholder,
    );
    add(
      `getInvolvedPage-${lang}`,
      "getInvolvedPage",
      {
        language: lang,
        donateIntro: c.involved.donateIntro,
        volunteerText: c.involved.volunteerText,
        partnerText: c.involved.partnerText,
        partnerBenefits: c.involved.partnerBenefits,
      },
      !c.involved.placeholder,
    );
    add(
      `legalPage-privacy-${lang}`,
      "legalPage",
      {
        language: lang,
        title: c.privacy.title,
        body: htmlToRich(c.privacy.bodyHtml),
        lastReviewed: c.privacy.lastReviewed ?? "",
        reviewedBy: "",
      },
      !c.privacy.placeholder,
    );
  }

  for (const p of content.en.partners)
    add(
      `partner-${slugify(p.name)}`,
      "partner",
      { name: p.name, url: p.url ?? "", logo: null, permissionConfirmed: !!p.permissionConfirmed, since: "" },
      true,
    );

  return rows;
}

export function toSql(rows, now = Date.now()) {
  const q = (s) => (s === null ? "NULL" : `'${String(s).replace(/'/g, "''")}'`);
  return rows
    .map(({ id, type, data, publish }) => {
      const json = JSON.stringify(data);
      return `INSERT OR IGNORE INTO content (id, type, data, published, created_at, updated_at, updated_by, published_at, published_by) VALUES (${q(id)}, ${q(type)}, ${q(json)}, ${publish ? q(json) : "NULL"}, ${now}, ${now}, 'seed', ${publish ? now : "NULL"}, ${publish ? "'seed'" : "NULL"});`;
    })
    .join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const sql = toSql(buildRows());
  if (process.argv.includes("--local")) {
    const dir = mkdtempSync(join(tmpdir(), "seed-"));
    const file = join(dir, "seed.sql");
    writeFileSync(file, sql);
    try {
      execFileSync(
        "pnpm",
        [
          "exec",
          "wrangler",
          "d1",
          "execute",
          "umbrella-admin",
          "-c",
          "wrangler.dev.toml",
          "--local",
          "--file",
          file,
        ],
        {
          stdio: "ignore",
          env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
          shell: process.platform === "win32",
        },
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    console.log(`Loaded ${sql.split("\n").length} items into the local test database.`);
  } else {
    process.stdout.write(sql + "\n");
  }
}
