import { describe, it, expect } from "vitest";
import { linkProblem, isSpecificLink } from "../studio/lib/links";

describe("Proof and source links", () => {
  it("accepts links to one post or document", () => {
    for (const ok of [
      "https://www.instagram.com/p/DAbc123xYz/",
      "https://www.instagram.com/reel/DAbc123xYz/",
      "https://www.instagram.com/theumbrella_foundation/p/DAbc123xYz/",
      "https://www.tiktok.com/@esko_donald/video/7412345678901234567",
      "https://vm.tiktok.com/ZMabc123/",
      "https://www.facebook.com/tma/posts/pfbid0abc",
      "https://www.youtube.com/watch?v=abc123",
      "https://youtu.be/abc123",
      "https://example.or.tz/news/award-2026.pdf",
    ])
      expect(linkProblem(ok), ok).toBeNull();
  });

  it("rejects whole sites, profiles and unsafe links", () => {
    for (const bad of [
      "https://instagram.com",
      "https://www.instagram.com/",
      "https://www.instagram.com/theumbrella_foundation/",
      "https://www.tiktok.com/@esko_donald",
      "https://www.youtube.com/watch",
      "https://tanzaniamarketingawards.co.tz/",
      "http://example.com/post/1",
      "instagram.com/p/abc",
    ])
      expect(linkProblem(bad), bad).not.toBeNull();
  });

  it("treats an empty link as nothing to check", () => {
    expect(linkProblem(null)).toBeNull();
    expect(isSpecificLink(null)).toBe(false);
    expect(isSpecificLink("https://www.instagram.com/p/x1/")).toBe(true);
  });
});

describe("Links on the website", () => {
  it("leaves out a vague link in previews and stops a production build", async () => {
    const { vi } = await import("vitest");
    vi.resetModules();
    vi.stubEnv("STRICT_CONTENT", "false");
    const preview = await import("../src/lib/strict");
    expect(preview.shownLink("Story", "https://instagram.com")).toBeNull();
    expect(preview.shownLink("Story", "https://www.instagram.com/p/x1/")).toBe(
      "https://www.instagram.com/p/x1/",
    );

    vi.resetModules();
    vi.stubEnv("STRICT_CONTENT", "true");
    const prod = await import("../src/lib/strict");
    expect(() => prod.shownLink("Story", "https://instagram.com")).toThrow(/not a link to one post/);
    vi.unstubAllEnvs();
  });
});
