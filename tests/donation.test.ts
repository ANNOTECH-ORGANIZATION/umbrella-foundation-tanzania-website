import { describe, it, expect } from "vitest";
import { isVerified, verificationProblems, formatNumber, type DonationChannel } from "../src/config/donation";

const ok: DonationChannel = {
  type: "mpesa",
  number: "0723654885",
  registeredName: "THE UMBRELLA FOUNDATION",
  verifiedOn: "2027-01-10",
  verifiedBy: ["Foundation lead", "Second person"],
};

describe("payment details guard (R-DON-02, R-DON-03)", () => {
  it("accepts a channel confirmed by two people on a date", () => {
    expect(verificationProblems(ok)).toEqual([]);
    expect(isVerified(ok)).toBe(true);
  });

  it("rejects a missing or malformed date", () => {
    expect(isVerified({ ...ok, verifiedOn: null })).toBe(false);
    expect(isVerified({ ...ok, verifiedOn: "10/01/2027" })).toBe(false);
  });

  it("rejects one person, or the same person twice", () => {
    expect(isVerified({ ...ok, verifiedBy: ["Foundation lead"] })).toBe(false);
    expect(isVerified({ ...ok, verifiedBy: ["Asha", " asha "] })).toBe(false);
  });

  it("rejects a number that is not a Tanzanian mobile number", () => {
    expect(isVerified({ ...ok, number: "0723 654 885" })).toBe(false);
    expect(isVerified({ ...ok, number: "072365488" })).toBe(false);
  });

  it("formats the number for reading", () => {
    expect(formatNumber("0723654885")).toBe("0723 654 885");
  });
});
