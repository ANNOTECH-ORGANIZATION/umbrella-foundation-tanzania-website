import { describe, expect, it, vi } from "vitest";

// The site's CI job does not install the Studio's packages. The schema files only need
// sanity's defineField/defineType, which return their argument unchanged.
vi.mock("sanity", () => ({ defineField: <T>(x: T) => x, defineType: <T>(x: T) => x }));
import { toHTML } from "@portabletext/to-html";
import { buildDocuments, toPortableText } from "../scripts/sanity-seed.mjs";
import { schemaTypes } from "../studio/schemaTypes";
import { seedContent } from "../src/content-seed/seed";

type Doc = Record<string, unknown> & { _id: string; _type: string };
const docs: Doc[] = buildDocuments();
// The renderer escapes ' and " as entities; a browser shows the same text.
const decode = (h: string) => h.replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
const baseId = (id: string) => id.replace(/^drafts\./, "");

describe("seed import for Sanity (scripts/sanity-seed.mjs)", () => {
  it("gives every document a unique id", () => {
    const ids = docs.map((d) => baseId(d._id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses only document types and fields the Studio knows", () => {
    for (const d of docs) {
      const type = schemaTypes.find((t) => t.name === d._type) as { fields?: { name: string }[] } | undefined;
      expect(type, d._type).toBeDefined();
      const fields = new Set(type!.fields!.map((f) => f.name));
      for (const k of Object.keys(d).filter((k) => !k.startsWith("_")))
        expect(fields.has(k), `${d._id}: field "${k}"`).toBe(true);
    }
  });

  it("points every reference at a document in the import", () => {
    const ids = new Set(docs.map((d) => baseId(d._id)));
    const refs = JSON.stringify(docs).matchAll(/"_ref":"([^"]+)"/g);
    for (const [, r] of refs) expect(ids.has(r!), r).toBe(true);
    // published documents may only point at published ones
    const published = new Set(docs.filter((d) => !d._id.startsWith("drafts.")).map((d) => d._id));
    for (const d of docs.filter((d) => !d._id.startsWith("drafts.")))
      for (const [, r] of JSON.stringify(d).matchAll(/"_ref":"([^"]+)"/g))
        expect(published.has(r!)).toBe(true);
  });

  it("imports placeholder content only as drafts, and no story without consent as published", () => {
    for (const d of docs.filter((d) => d._type === "story")) {
      if (!d.consentConfirmed || !d.approvedBy) expect(d._id.startsWith("drafts."), d._id).toBe(true);
    }
    const published = docs.filter((d) => !d._id.startsWith("drafts.")).map((d) => d._type);
    expect(new Set(published)).toEqual(new Set(["focusArea", "location", "homePage", "partner"]));
    // the one published page is the English home page, which is not a placeholder
    expect(seedContent("en").home.placeholder).toBeFalsy();
    for (const lang of ["sw", "en"] as const)
      expect(docs.find((d) => baseId(d._id) === `aboutPage-${lang}`)!._id.startsWith("drafts.")).toBe(
        !!seedContent(lang).about.placeholder,
      );
  });

  it("keeps fixed page ids the Studio uses for single pages", () => {
    const ids = docs.map((d) => baseId(d._id));
    for (const id of [
      "homePage-sw",
      "homePage-en",
      "aboutPage-en",
      "getInvolvedPage-sw",
      "legalPage-privacy-en",
    ])
      expect(ids).toContain(id);
  });

  it("turns the seed's rich text into Portable Text that renders back to the same HTML", () => {
    for (const lang of ["sw", "en"] as const) {
      const c = seedContent(lang);
      for (const html of [c.about.originHtml, c.privacy.bodyHtml, ...c.stories.map((s) => s.bodyHtml)])
        expect(decode(toHTML(toPortableText(html)))).toBe(html);
    }
  });
});
