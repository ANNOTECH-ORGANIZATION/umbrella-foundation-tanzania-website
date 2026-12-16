import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { routes } from "../src/i18n";

const rules = readFileSync(new URL("../public/_redirects", import.meta.url), "utf8")
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"))
  .map((l) => l.split(/\s+/));
const pages = new Set(Object.values(routes).flatMap((r) => Object.values(r)));

describe("Redirects and short links", () => {
  it("every rule has a source, a target and a status", () => {
    for (const r of rules) {
      expect(r, r.join(" ")).toHaveLength(3);
      expect(["301", "302"]).toContain(r[2]);
    }
  });

  it("every target is a real page (fails when page addresses change, D-08)", () => {
    const missing = rules.map((r) => r[1].split("?")[0]).filter((p) => !pages.has(p));
    expect(missing).toEqual([]);
  });

  it("no short link hides a real page, and none repeats", () => {
    const sources = rules.map((r) => r[0]);
    expect(sources.filter((s) => s !== "/" && (pages.has(s) || pages.has(`${s}/`)))).toEqual([]);
    expect(new Set(sources).size).toBe(sources.length);
  });

  it("each short link has its pair in the other language", () => {
    const targets = new Map(rules.map((r) => [r[0], r[1]]));
    const pair = (a: string, b: string) => {
      const [ta, tb] = [targets.get(a)!, targets.get(b)!].map((t) => t.split("?")[0]);
      const key = (Object.keys(routes) as (keyof typeof routes)[]).find((k) => routes[k].sw === ta);
      expect(key, a).toBeDefined();
      expect(routes[key!].en, `${a} ↔ ${b}`).toBe(tb);
    };
    pair("/changia", "/donate");
    pair("/jitolee", "/volunteer");
    pair("/hadithi", "/stories");
    pair("/kuhusu", "/about");
    pair("/mawasiliano", "/contact");
  });
});
