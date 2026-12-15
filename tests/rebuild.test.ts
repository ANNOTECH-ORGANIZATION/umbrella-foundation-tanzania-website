import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("Publishing rebuilds the site", () => {
  it("the Sanity webhook filter (doc 08 §3a) covers every type the site reads", () => {
    const filter = read("docs/08-deployment-and-operations.md").match(/Filter: `_type in \[([^\]]+)\]`/);
    expect(filter).not.toBeNull();
    const listed = new Set([...filter![1].matchAll(/"(\w+)"/g)].map((m) => m[1]));
    const read_ = [...read("src/lib/content.ts").matchAll(/_type == "(\w+)"/g)].map((m) => m[1]);
    expect(read_.length).toBeGreaterThan(5);
    expect(read_.filter((t) => !listed.has(t))).toEqual([]);
  });

  it("the nightly rebuild runs just after midnight in Tanzania (UTC+3)", () => {
    const cron = read(".github/workflows/nightly-rebuild.yml").match(/cron: "(\d+) (\d+) \* \* \*"/);
    expect(cron).not.toBeNull();
    const tzHour = (Number(cron![2]) + 3) % 24;
    expect(tzHour).toBe(0);
  });
});
