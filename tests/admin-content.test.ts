import { describe, expect, it } from "vitest";
import { richToHtml, htmlToRich } from "../src/lib/richtext";
import { publishProblems, typeDef, TYPES, slugify, type Doc } from "../functions/_lib/types";
import { imageInfo } from "../functions/_lib/media";
import { seedContent } from "../src/content-seed/seed";
import { buildRows, toSql } from "../scripts/admin-seed.mjs";

const story = typeDef("story")!;
const complete: Doc = {
  language: "en",
  title: "Haji returns to university",
  slug: "haji-returns-to-university",
  date: "2026-11-03",
  focusArea: "education",
  location: "location-dar-es-salaam-ubungo",
  summary: "Haji starts his degree.",
  whatWasDone: "Support for fees.",
  fundedBy: "Wana-Umbrella",
  outcome: "He began his studies.",
  mainImage: { key: "img/2026-12/0b7e4c1a-1111-4a2b-9c3d-123456789abc.webp", alt: "Haji with his letter" },
  gallery: [],
  sourcePostUrl: "",
  beneficiaryNaming: "firstName",
  consentConfirmed: true,
  approvedBy: "Esco Donald Mkandawile",
  approvedOn: "2026-12-01",
};

describe("admin text format (src/lib/richtext.ts)", () => {
  it("makes paragraphs, headings and italics, and escapes everything else", () => {
    expect(richToHtml("## Heading\n\nOne\nline _two_.\n\n<b>x</b>")).toBe(
      "<h2>Heading</h2><p>One line <em>two</em>.</p><p>&lt;b&gt;x&lt;/b&gt;</p>",
    );
    expect(richToHtml("snake_case_name stays")).toBe("<p>snake_case_name stays</p>");
  });

  it("round-trips every seed text", () => {
    for (const lang of ["sw", "en"] as const) {
      const c = seedContent(lang);
      for (const html of [c.about.originHtml, c.privacy.bodyHtml, ...c.stories.map((s) => s.bodyHtml)])
        expect(richToHtml(htmlToRich(html)).replace(/&#39;/g, "'")).toBe(html);
    }
  });
});

describe("publish checks (functions/_lib/types.ts)", () => {
  it("lets a complete story through", () => {
    expect(publishProblems(story, complete, "2026-12-18")).toEqual([]);
  });

  it("blocks a story without consent, approver, photo description, or with a future date", () => {
    const p = (d: Doc) => publishProblems(story, { ...complete, ...d }, "2026-12-18").join(" ");
    expect(p({ consentConfirmed: false })).toMatch(/consent/);
    expect(p({ approvedBy: "" })).toMatch(/Approved by: required/);
    expect(p({ mainImage: null })).toMatch(/Main photo: required/);
    expect(p({ mainImage: { key: "img/x.webp", alt: "x" } })).toMatch(/alt text/);
    expect(p({ date: "2027-01-01" })).toMatch(/future/);
    expect(p({ summary: "x".repeat(201) })).toMatch(/at most 200/);
    expect(p({ sourcePostUrl: "https://www.instagram.com/" })).toMatch(/Original TikTok/);
    expect(p({ gallery: [{ key: "img/a.webp", alt: "" }] })).toMatch(/every extra photo/);
    expect(p({ mainImage: { key: "img/x.jpg", alt: "Haji with his letter", bytes: 3_000_000 } })).toMatch(
      /too large/,
    );
  });

  it("checks the notice dates and links", () => {
    const notice = typeDef("siteNotice")!;
    const ok: Doc = {
      language: "sw",
      active: true,
      level: "warning",
      message: "Akaunti hii si yetu.",
      from: "2026-12-10",
    };
    expect(publishProblems(notice, ok)).toEqual([]);
    expect(publishProblems(notice, { ...ok, until: "2026-12-01" }).join()).toMatch(/before the start/);
    expect(publishProblems(notice, { ...ok, linkUrl: "http://example.org" }).join()).toMatch(/https/);
  });

  it("covers every type the website reads", () => {
    expect(TYPES.map((t) => t.type).sort()).toEqual(
      [
        "aboutPage",
        "focusArea",
        "getInvolvedPage",
        "homePage",
        "legalPage",
        "location",
        "partner",
        "siteNotice",
        "story",
        "teamMember",
        "timelineEvent",
      ].sort(),
    );
  });

  it("makes web addresses", () => {
    expect(slugify("Ujenzi wa Shule: Msata & Bagamoyo!")).toBe("ujenzi-wa-shule-msata-bagamoyo");
  });
});

describe("photo headers (functions/_lib/media.ts)", () => {
  it("reads PNG, JPEG and WebP sizes and refuses anything else", () => {
    const pngHead = new Uint8Array(24);
    pngHead.set([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 7, 8, 0, 0, 4, 176,
    ]);
    expect(imageInfo(pngHead)).toEqual({ type: "image/png", width: 1800, height: 1200 });
    const jpg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8, 3, 0x20, 4, 0xb0, 3, 0, 0, 0,
    ]);
    expect(imageInfo(jpg)).toEqual({ type: "image/jpeg", width: 1200, height: 800 });
    const webp = new Uint8Array(30);
    webp.set([...new TextEncoder().encode("RIFF"), 0, 0, 0, 0, ...new TextEncoder().encode("WEBPVP8X")]);
    webp.set([0x3f, 0x06, 0x00, 0xaf, 0x04, 0x00], 24);
    expect(imageInfo(webp)).toEqual({ type: "image/webp", width: 1600, height: 1200 });
    expect(imageInfo(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});

describe("loading the current texts (scripts/admin-seed.mjs)", () => {
  const rows: { id: string; type: string; data: Record<string, unknown>; publish: boolean }[] = buildRows();

  it("uses only the admin's types and fields", () => {
    for (const r of rows) {
      const def = typeDef(r.type)!;
      expect(def, r.type).toBeDefined();
      const fields = new Set(["language", "translationGroup", ...def.fields.map((f) => f.name)]);
      for (const k of Object.keys(r.data)) expect(fields.has(k), `${r.id}: ${k}`).toBe(true);
    }
  });

  it("publishes nothing still marked placeholder, and no story without consent", () => {
    for (const r of rows.filter((r) => r.type === "story")) expect(r.publish).toBe(false);
    expect(rows.find((r) => r.id === "aboutPage-en")!.publish).toBe(!seedContent("en").about.placeholder);
  });

  it("points stories at focus areas and places that exist", () => {
    const groups = new Set(rows.filter((r) => r.type === "focusArea").map((r) => r.data.translationGroup));
    const places = new Set(rows.filter((r) => r.type === "location").map((r) => r.id));
    for (const r of rows.filter((r) => r.type === "story")) {
      expect(groups.has(r.data.focusArea)).toBe(true);
      expect(places.has(String(r.data.location))).toBe(true);
    }
  });

  it("writes SQL that never overwrites and escapes quotes", () => {
    const sql: string = toSql([{ id: "x", type: "partner", data: { name: "O'Neil" }, publish: false }], 1);
    expect(sql).toBe(
      `INSERT OR IGNORE INTO content (id, type, data, published, created_at, updated_at, updated_by, published_at, published_by) VALUES ('x', 'partner', '{"name":"O''Neil"}', NULL, 1, 1, 'seed', NULL, NULL);`,
    );
  });
});

describe("form steps", () => {
  it("put every field of a stepped type in exactly one step", () => {
    for (const t of TYPES.filter((t) => t.steps)) {
      const inSteps = t.steps!.flatMap(([, names]) => names);
      expect([...inSteps].sort()).toEqual(t.fields.map((f) => f.name).sort());
      expect(new Set(inSteps).size).toBe(inSteps.length);
    }
  });
});
