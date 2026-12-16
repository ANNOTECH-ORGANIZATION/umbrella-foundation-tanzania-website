import { describe, it, expect, afterEach } from "vitest";
import { breadcrumbList, organization } from "../src/lib/structured";
import { site } from "../src/config/site";

const BASE = "https://umbrellafoundation.or.tz";
const founder = site.founder as { verified: boolean };

describe("Structured data for search engines", () => {
  afterEach(() => {
    founder.verified = false;
  });

  it("breadcrumbs start at the language's home and number each step", () => {
    const b = breadcrumbList("sw", [{ name: "Hadithi", path: "/sw/hadithi/" }], BASE);
    expect(b.itemListElement.map((i) => [i.position, i.item])).toEqual([
      [1, `${BASE}/sw/`],
      [2, `${BASE}/sw/hadithi/`],
    ]);
  });

  it("lists only the foundation's own accounts as the foundation", () => {
    const org = organization(BASE);
    const own = site.social.filter((s) => s.owner === "foundation").map((s) => s.url);
    expect(org.sameAs).toEqual(own);
    for (const s of site.social.filter((x) => x.owner === "founder")) expect(org.sameAs).not.toContain(s.url);
  });

  it("names the founder only once the spelling is confirmed (Q6)", () => {
    expect("founder" in organization(BASE)).toBe(false);
    founder.verified = true;
    const org = organization(BASE) as { founder?: { name: string; sameAs?: string[] } };
    expect(org.founder?.name).toBe(site.founder.name);
    expect(org.founder?.sameAs?.length).toBeGreaterThan(0);
  });

  it("adds the registration number only when given", () => {
    expect("identifier" in organization(BASE)).toBe(false);
    expect(organization(BASE, "Reg. No. 123").identifier).toBe("Reg. No. 123");
  });
});
