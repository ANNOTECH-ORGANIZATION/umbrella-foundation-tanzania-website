import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { rows, markdown, spreadsheet } from "../scripts/sw-review.mjs";

const read = (f: string) => readFileSync(new URL(`../docs/reference/${f}`, import.meta.url), "utf8");

describe("Kiswahili review sheet (R-LNG-04)", () => {
  it("is up to date with src/i18n (run `pnpm sw-review` after changing a text)", async () => {
    const list = await rows();
    expect(read("kiswahili-review.md")).toBe(markdown(list));
    expect(read("kiswahili-review.csv")).toBe(spreadsheet(list));
  });

  it("lists every text with both languages, numbered the same in both files", async () => {
    const list = await rows();
    expect(list.every((r) => r.en && r.sw)).toBe(true);
    const md = markdown(list);
    expect(md.match(/^\| \d+ \|/gm)).toHaveLength(list.length);
    const lines = spreadsheet(list).trim().split("\r\n");
    expect(lines).toHaveLength(list.length + 1);
    const firstMd = md.match(/^\| 1 \| ([^|]+) \|/m)![1].trim();
    expect(lines[1]).toContain(`"${firstMd}"`);
  });

  it("escapes text that would break a table or a spreadsheet cell", () => {
    const list = [{ key: "x.y", group: "G", en: 'A | "B"', sw: "C\nD" }];
    expect(markdown(list)).toContain('| A \\| "B" | C D |');
    expect(spreadsheet(list)).toContain('"A | ""B"""');
  });
});
