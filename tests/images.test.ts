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

  it("uses the admin's 800 px copy for small displays and the full photo for large ones", () => {
    const img = { url: "/media/img/2026-12/0b7e4c1a-1111-4a2b-9c3d-123456789abc.webp", alt: "a" };
    expect(imgUrl(img, 480)).toBe("/media/img/2026-12/0b7e4c1a-1111-4a2b-9c3d-123456789abc-800.webp");
    expect(imgUrl(img, 800)).toMatch(/-800\.webp$/);
    expect(imgUrl(img, 1200)).toBe(img.url);
    expect(imgUrl({ url: "/brand/logo.png", alt: "a" }, 480)).toBe("/brand/logo.png");
  });
});
