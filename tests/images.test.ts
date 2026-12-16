import { describe, it, expect } from "vitest";
import { imgHeight, imgUrl } from "../src/lib/content";

describe("story images", () => {
  it("keeps each photo's own shape so the page does not jump while loading", () => {
    expect(imgHeight({ url: "x", alt: "a", width: 1600, height: 1200 }, 480)).toBe(360);
    expect(imgHeight({ url: "x", alt: "a", width: 1080, height: 1920 }, 480)).toBe(853);
  });

  it("assumes 3:2 when the size is unknown", () => {
    expect(imgHeight({ url: "x", alt: "a" }, 480)).toBe(320);
  });

  it("asks the Sanity CDN for a resized WebP", () => {
    expect(imgUrl({ url: "https://cdn.sanity.io/images/p/d/abc.jpg", alt: "a" }, 480)).toBe(
      "https://cdn.sanity.io/images/p/d/abc.jpg?w=480&fm=webp&q=70&fit=max",
    );
  });
});
