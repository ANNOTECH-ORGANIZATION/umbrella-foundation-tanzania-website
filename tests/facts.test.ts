import { describe, it, expect } from "vitest";
import { facts, visibleFacts } from "../src/config/facts";

describe("trust strip facts (R-CON-02)", () => {
  it("shows only facts that are verified AND have a proof link", () => {
    for (const f of visibleFacts()) {
      expect(f.verified).toBe(true);
      expect(f.proofUrl).toMatch(/^https:\/\//);
    }
  });

  it("hides a fact that is verified but has no proof", () => {
    const f = facts[0]!;
    const saved = { ...f };
    Object.assign(f, { verified: true, proofUrl: null });
    expect(visibleFacts()).not.toContain(f);
    Object.assign(f, { proofUrl: "https://example.org/proof.pdf" });
    expect(visibleFacts()).toContain(f);
    Object.assign(f, saved);
  });

  it("hides a fact that has proof but is not verified", () => {
    const f = facts[1]!;
    const saved = { ...f };
    Object.assign(f, { verified: false, proofUrl: "https://example.org/proof.pdf" });
    expect(visibleFacts()).not.toContain(f);
    Object.assign(f, saved);
  });
});
