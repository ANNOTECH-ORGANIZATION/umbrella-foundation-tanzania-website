import { describe, it, expect } from "vitest";
import { getAllStories, getRelated } from "../src/lib/content";

describe("related stories", async () => {
  const all = await getAllStories();
  const story = all.find((s) => s.slug === "haji-returns-to-university")!;
  const related = await getRelated(story);

  it("never includes the story itself or its translation", () => {
    expect(related.some((s) => s.translationGroup === story.translationGroup)).toBe(false);
  });

  it("returns at most 3, one version per story", () => {
    expect(related.length).toBeLessThanOrEqual(3);
    expect(new Set(related.map((s) => s.translationGroup)).size).toBe(related.length);
  });

  it("puts stories on the same topic first", () => {
    const sameTopic = all.filter(
      (s) => s.focusArea.key === story.focusArea.key && s.translationGroup !== story.translationGroup,
    );
    if (sameTopic.length > 0) expect(related[0]!.focusArea.key).toBe(story.focusArea.key);
  });
});
