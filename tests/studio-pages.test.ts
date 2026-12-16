import { describe, it, expect } from "vitest";
import { SITE_PATHS, pageId, sitePath, PAGES } from "../studio/structure/pages";
import { routes } from "../src/i18n";

describe("Studio: fixed pages and 'View on website'", () => {
  it("uses the same paths as the website's routes", () => {
    expect(SITE_PATHS.homePage).toEqual(routes.home);
    expect(SITE_PATHS.aboutPage).toEqual(routes.about);
    expect(SITE_PATHS.getInvolvedPage).toEqual(routes.involved);
    expect(SITE_PATHS.legalPage).toEqual(routes.privacy);
    expect(SITE_PATHS.story).toEqual(routes.stories);
  });

  it("gives each page one fixed ID per language", () => {
    expect(pageId("homePage", "sw")).toBe("homePage-sw");
    expect(pageId("legalPage", "en", "privacy")).toBe("legalPage-privacy-en");
    const ids = PAGES.flatMap((p) =>
      (["sw", "en"] as const).map((l) => pageId(p.type, l, "key" in p ? p.key : undefined)),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("links stories and pages to their live address", () => {
    expect(sitePath({ _type: "story", language: "sw", slug: { current: "haji" } })).toBe("/sw/hadithi/haji/");
    expect(sitePath({ _type: "story", language: "en", slug: { current: "haji" } })).toBe("/en/stories/haji/");
    expect(sitePath({ _type: "aboutPage", language: "en" })).toBe("/en/about/");
  });

  it("has no link for documents without a page, or a story without a slug", () => {
    expect(sitePath({ _type: "story", language: "sw" })).toBeNull();
    expect(sitePath({ _type: "partner" })).toBeNull();
    expect(sitePath({ _type: "homePage" })).toBeNull();
  });
});
