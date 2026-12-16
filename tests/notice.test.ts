import { describe, it, expect } from "vitest";
import { isNoticeShown, todayInTanzania } from "../src/lib/notice";
import type { SiteNotice } from "../src/lib/types";

const n: SiteNotice = {
  level: "warning",
  message: "A fake account is asking for money in our name.",
  from: "2027-01-10",
  until: "2027-01-31",
  linkUrl: null,
  linkText: null,
};

describe("site notice", () => {
  it("shows between its start and end dates, inclusive", () => {
    expect(isNoticeShown(n, "2027-01-10")).toBe(true);
    expect(isNoticeShown(n, "2027-01-31")).toBe(true);
  });

  it("hides before the start and after the end", () => {
    expect(isNoticeShown(n, "2027-01-09")).toBe(false);
    expect(isNoticeShown(n, "2027-02-01")).toBe(false);
  });

  it("with no end date, stays until switched off", () => {
    expect(isNoticeShown({ ...n, until: null }, "2030-01-01")).toBe(true);
  });

  it("never shows an empty message or no notice", () => {
    expect(isNoticeShown({ ...n, message: "  " }, "2027-01-15")).toBe(false);
    expect(isNoticeShown(null, "2027-01-15")).toBe(false);
  });

  it("uses the date in Tanzania (UTC+3)", () => {
    expect(todayInTanzania(new Date("2027-01-09T22:30:00Z"))).toBe("2027-01-10");
    expect(todayInTanzania(new Date("2027-01-09T20:30:00Z"))).toBe("2027-01-09");
  });
});
