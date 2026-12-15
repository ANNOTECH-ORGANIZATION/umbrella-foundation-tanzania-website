import { describe, it, expect } from "vitest";
import { translationDraft, COPY, MATCH } from "../studio/actions/translationDraft";

const story = {
  _id: "abc",
  _type: "story",
  language: "sw" as const,
  translationGroup: "g1",
  title: "Haji arudi chuoni",
  summary: "Muhtasari",
  date: "2026-11-03",
  location: { _type: "reference", _ref: "loc-dar" },
  focusArea: { _type: "reference", _ref: "fa-edu-sw" },
  sourcePostUrl: "https://www.tiktok.com/@esko_donald/video/1",
  beneficiaryNaming: "firstName",
  mainImage: {
    _type: "image",
    asset: { _ref: "image-1" },
    hotspot: { x: 0.5 },
    alt: "Haji akiwa chuoni",
    caption: "Maelezo",
  },
  gallery: [{ _type: "image", _key: "k1", asset: { _ref: "image-2" }, alt: "Picha", caption: "Maelezo" }],
  consentConfirmed: true,
  consentNote: "Faili la ofisi",
  approvedBy: "Esco",
  approvedOn: "2026-11-04",
};

describe("Studio: create the other-language version", () => {
  const draft = translationDraft(story, "en", "fa-edu-en");

  it("links it to the same story in the other language", () => {
    expect(draft).toMatchObject({ _type: "story", language: "en", translationGroup: "g1" });
  });

  it("copies what does not depend on language", () => {
    expect(draft).toMatchObject({
      date: "2026-11-03",
      location: { _ref: "loc-dar" },
      sourcePostUrl: story.sourcePostUrl,
      beneficiaryNaming: "firstName",
      focusArea: { _type: "reference", _ref: "fa-edu-en" },
    });
  });

  it("copies photos but never their alt text or captions", () => {
    expect(draft.mainImage).toEqual({ _type: "image", asset: { _ref: "image-1" }, hotspot: { x: 0.5 } });
    expect(draft.gallery).toEqual([{ _type: "image", _key: "k1", asset: { _ref: "image-2" } }]);
  });

  it("never copies text, consent or approval (they are redone per language)", () => {
    for (const f of [
      "title",
      "summary",
      "consentConfirmed",
      "consentNote",
      "approvedBy",
      "approvedOn",
      "_id",
    ]) {
      expect(draft).not.toHaveProperty(f);
    }
  });

  it("covers every language-specific document type", () => {
    expect(Object.keys(COPY).sort()).toEqual(Object.keys(MATCH).sort());
  });
});
