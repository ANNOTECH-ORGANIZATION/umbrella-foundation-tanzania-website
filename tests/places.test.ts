import { describe, it, expect } from "vitest";
import { regionSlug } from "../src/lib/content";
import { placePath, onlyInAnchor } from "../src/i18n";

describe("stories by place", () => {
  it("turns region names into URL slugs", () => {
    expect(regionSlug("Dar es Salaam")).toBe("dar-es-salaam");
    expect(regionSlug("Pwani")).toBe("pwani");
    expect(regionSlug("  Kilimanjaro ")).toBe("kilimanjaro");
    expect(regionSlug("Unguja Mjini/Magharibi")).toBe("unguja-mjini-magharibi");
  });

  it("builds matching place paths in both languages", () => {
    expect(placePath("sw", "dodoma")).toBe("/sw/hadithi/mahali/dodoma/");
    expect(placePath("en", "dodoma")).toBe("/en/stories/place/dodoma/");
  });

  it("names the one-language banner anchor after the story's language", () => {
    expect(onlyInAnchor("en")).toBe("only-en");
  });
});
