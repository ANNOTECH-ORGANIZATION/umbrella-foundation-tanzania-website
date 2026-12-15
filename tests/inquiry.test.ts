import { describe, it, expect } from "vitest";
import { parseInquiry, formatEmail } from "../src/lib/inquiry";

const good = {
  name: "Amina",
  contact: "0712 345 678",
  type: "volunteer",
  message: "I would like to help in Dodoma.",
  language: "sw",
  website: "",
};

describe("parseInquiry", () => {
  it("accepts a valid submission", () => {
    const r = parseInquiry(good);
    expect(r.ok).toBe(true);
  });

  it("accepts an email address as contact", () => {
    expect(parseInquiry({ ...good, contact: "amina@example.com" }).ok).toBe(true);
  });

  it("rejects a filled honeypot as spam (R-FRM-02)", () => {
    const r = parseInquiry({ ...good, website: "http://spam" });
    expect(r).toEqual({ ok: false, errors: ["spam"] });
  });

  it("reports each invalid field", () => {
    const r = parseInquiry({ name: "A", contact: "x", type: "hacker", message: "short", language: "fr" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.sort()).toEqual(["contact", "language", "message", "name", "type"]);
  });

  it("rejects messages over 2,000 characters", () => {
    const r = parseInquiry({ ...good, message: "a".repeat(2001) });
    expect(r.ok).toBe(false);
  });
});

describe("formatEmail", () => {
  it("cannot be used for header injection", () => {
    const r = parseInquiry({ ...good, name: "Eve\r\nBcc: victim@example.com" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(formatEmail(r.value, "https://x").subject).not.toMatch(/[\r\n]/);
  });

  it("sets reply-to only for email contacts", () => {
    const a = parseInquiry(good);
    const b = parseInquiry({ ...good, contact: "amina@example.com" });
    if (a.ok) expect(formatEmail(a.value, "u").replyTo).toBeUndefined();
    if (b.ok) expect(formatEmail(b.value, "u").replyTo).toBe("amina@example.com");
  });
});
