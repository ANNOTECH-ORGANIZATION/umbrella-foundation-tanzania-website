import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { routes } from "../src/i18n";

const text = readFileSync(new URL("../public/.well-known/security.txt", import.meta.url), "utf8");
const field = (name: string) => text.match(new RegExp(`^${name}: (.+)$`, "m"))?.[1];

describe("security.txt (RFC 9116, doc 06)", () => {
  it("has a contact on this site and a canonical address", () => {
    const contact = new URL(field("Contact")!);
    expect(Object.values(routes.contact)).toContain(contact.pathname);
    expect(field("Canonical")).toMatch(/\/\.well-known\/security\.txt$/);
  });

  it("has not expired, and is renewed at least 30 days before it does (doc 08)", () => {
    const expires = Date.parse(field("Expires")!);
    const days = (expires - Date.now()) / 86_400_000;
    expect(
      days,
      "Expires is in the past or within 30 days: set a new date, less than a year ahead",
    ).toBeGreaterThan(30);
    expect(days, "RFC 9116: Expires should be less than a year ahead").toBeLessThan(366);
  });
});
