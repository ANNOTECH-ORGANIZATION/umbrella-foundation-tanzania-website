import { describe, it, expect } from "vitest";
import {
  storyChecklist,
  readyToPublish,
  todayTZ,
  otherVersion,
  type StoryDraft,
} from "../studio/lib/storyChecklist";

const complete: StoryDraft = {
  title: "Shoe drive in Msata",
  slug: { current: "shoe-drive-msata" },
  date: "2026-08-13",
  focusArea: { _ref: "fa-1" },
  location: { _ref: "loc-1" },
  summary: "Pupils in Msata received school shoes.",
  whatWasDone: "Shoes handed out at the school.",
  fundedBy: "Donations from Wana-Umbrella",
  outcome: "120 pupils have shoes for the school year.",
  mainImage: { asset: { _ref: "image-1" }, alt: "Pupils holding new shoes" },
  gallery: [],
  sourcePostUrl: "https://www.instagram.com/p/DAbc123/",
  consentConfirmed: true,
  approvedBy: "Foundation lead",
  approvedOn: "2026-08-20",
};
const failing = (d: StoryDraft) =>
  storyChecklist(d, "2026-12-15")
    .filter((c) => !c.ok && c.required)
    .map((c) => c.label);

describe("Studio: Ready to publish? checklist", () => {
  it("passes a complete story", () => {
    expect(failing(complete)).toEqual([]);
    expect(readyToPublish(storyChecklist(complete, "2026-12-15"))).toBe(true);
  });

  it("blocks without consent or approver, with the reason", () => {
    const c = storyChecklist({ ...complete, consentConfirmed: false, approvedBy: "" }, "2026-12-15");
    expect(readyToPublish(c)).toBe(false);
    expect(failing({ ...complete, consentConfirmed: false, approvedBy: "" })).toEqual([
      "Written consent is on file",
      "Approved by and approved on",
    ]);
  });

  it("catches a missing alt text, a future date and a vague post link", () => {
    expect(failing({ ...complete, mainImage: { asset: { _ref: "i" }, alt: " " } })).toEqual([
      "Main photo with a description (alt text)",
    ]);
    expect(failing({ ...complete, gallery: [{ asset: { _ref: "g" } }] })).toEqual([
      "Every extra photo has a description",
    ]);
    expect(failing({ ...complete, date: "2027-01-01" })).toEqual(["Date of the activity"]);
    expect(failing({ ...complete, sourcePostUrl: "https://instagram.com" })).toEqual([
      "Link to the original post",
    ]);
    expect(failing({ ...complete, mainImage: { asset: { _ref: "i" }, alt: "kid" } })).toEqual([
      "Main photo with a description (alt text)",
    ]);
  });

  it("treats the post link as advice when it is empty", () => {
    const c = storyChecklist({ ...complete, sourcePostUrl: undefined }, "2026-12-15");
    expect(readyToPublish(c)).toBe(true);
    const item = c.find((x) => x.label === "Link to the original post");
    expect(item).toMatchObject({ ok: false, required: false });
  });

  it("uses the date in Tanzania", () => {
    expect(todayTZ(new Date("2026-12-14T21:30:00Z"))).toBe("2026-12-15");
  });
});

describe("Studio: the other language's version", () => {
  it("reports a published version", () => {
    const v = otherVersion("sw", [
      { _id: "abc", language: "en" },
      { _id: "drafts.abc", language: "en" },
    ]);
    expect(v).toMatchObject({ state: "published", name: "English", id: "abc" });
  });

  it("reports a draft that still needs publishing, with the ID to open", () => {
    const v = otherVersion("en", [{ _id: "drafts.xyz", language: "sw" }]);
    expect(v).toMatchObject({ state: "draft", name: "Kiswahili", id: "xyz" });
    expect(v.text).toMatch(/publish it too/);
  });

  it("explains what happens when there is none", () => {
    const v = otherVersion("sw", []);
    expect(v).toMatchObject({ state: "missing", id: null });
    expect(v.text).toMatch(/Create English version/);
    expect(v.text).toMatch(/only in Kiswahili/);
  });
});
