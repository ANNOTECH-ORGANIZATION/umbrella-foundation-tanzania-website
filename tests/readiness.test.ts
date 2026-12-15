import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { questionRefs, placeholderPaths, collect, render } from "../scripts/readiness.mjs";

describe("Launch readiness report", () => {
  it("reads question markers in the forms the code uses", () => {
    expect(questionRefs("x // [OPEN Q2] registration")).toEqual(["Q2"]);
    expect(questionRefs("| Email [OPEN Q26, Q29] for final test |")).toEqual(["Q26", "Q29"]);
    expect(questionRefs("placeholder: true, // to confirm [Q31, Q32]")).toEqual(["Q31", "Q32"]);
    expect(questionRefs("const a = [Q, 2];")).toEqual([]);
  });

  it("finds placeholders anywhere in the content, with their titles", () => {
    const tree = {
      home: { placeholder: true },
      stories: [
        { title: "A", placeholder: false },
        { title: "B", placeholder: true },
      ],
    };
    expect(placeholderPaths(tree)).toEqual(["home", 'stories[1] "B"']);
  });

  it("lists the unverified payment details as blocking while they are open", async () => {
    const report = await collect();
    const { text, blocking } = render(report);
    const { donation, isVerified } = await import("../src/config/donation");
    expect(text).toContain("# Launch readiness");
    if (!donation.channels.every(isVerified)) {
      expect(report.sections[0].items.length).toBeGreaterThan(0);
      expect(blocking).toBeGreaterThan(0);
    }
  });

  it("says ready when nothing is open", () => {
    const empty = { sections: [1, 2, 3, 4].map((n) => ({ title: `S${n}`, items: [] })), markers: [] };
    const { text, blocking } = render(empty);
    expect(blocking).toBe(0);
    expect(text).toContain("Ready from the code side");
  });

  it("runs under plain Node, as in CI (config files must not import other modules)", () => {
    const out = execFileSync(process.execPath, ["scripts/readiness.mjs"], { encoding: "utf8" });
    expect(out).toContain("# Launch readiness");
  });
});
