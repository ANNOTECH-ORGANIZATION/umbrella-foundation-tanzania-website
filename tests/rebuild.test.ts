import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("Publishing rebuilds the site", () => {
  it("every type the site reads can be edited and published in the admin", async () => {
    const { TYPES } = await import("../functions/_lib/types");
    const editable = new Set(TYPES.map((t) => t.type));
    const src = read("src/lib/content.ts");
    const read_ = [...src.matchAll(/of\("(\w+)"\)/g), ...src.matchAll(/fixed\(`(\w+)-/g)].map((m) => m[1]);
    expect(new Set(read_).size).toBeGreaterThan(8);
    expect(read_.filter((t) => !editable.has(t!))).toEqual([]);
  });

  it("Publish in the admin calls the deploy hook", () => {
    expect(read("functions/admin/c/[type]/[id]/index.ts")).toMatch(/waitUntil\(rebuild\(env\)\)/);
    expect(read("functions/_lib/content.ts")).toMatch(/fetch\(env\.DEPLOY_HOOK_URL, \{ method: "POST" \}\)/);
  });

  it("the nightly rebuild runs just after midnight in Tanzania (UTC+3)", () => {
    const cron = read(".github/workflows/nightly-rebuild.yml").match(/cron: "(\d+) (\d+) \* \* \*"/);
    expect(cron).not.toBeNull();
    const tzHour = (Number(cron![2]) + 3) % 24;
    expect(tzHour).toBe(0);
  });
});
