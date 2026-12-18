import { describe, expect, it } from "vitest";
import {
  DUMMY_HASH,
  hashPassword,
  oneTimePassword,
  passwordProblem,
  verifyPassword,
} from "../functions/_lib/password";

describe("admin passwords (functions/_lib/password.ts)", () => {
  it("verifies the right password and refuses a wrong one", async () => {
    const h = await hashPassword("mango tembo bahari 42");
    expect(h).toMatch(/^pbkdf2-sha256\$100000\$[A-Za-z0-9+/=]{24}\$[A-Za-z0-9+/=]{44}$/);
    expect(await verifyPassword("mango tembo bahari 42", h)).toBe(true);
    expect(await verifyPassword("mango tembo bahari 43", h)).toBe(false);
  });

  it("salts every hash, so the same password never gives the same hash", async () => {
    expect(await hashPassword("same password here")).not.toBe(await hashPassword("same password here"));
  });

  it("has a well-formed dummy hash that matches nothing", async () => {
    expect(DUMMY_HASH.split("$")).toHaveLength(4);
    expect(await verifyPassword("", DUMMY_HASH)).toBe(false);
    expect(await verifyPassword("anything", "not-a-hash")).toBe(false);
  });

  it("makes readable one-time passwords that differ every time", () => {
    const a = oneTimePassword();
    expect(a).toMatch(/^[a-km-zA-HJ-NP-Z2-9]{4}(-[a-km-zA-HJ-NP-Z2-9]{4}){3}$/);
    expect(new Set(Array.from({ length: 50 }, oneTimePassword)).size).toBe(50);
  });

  it("refuses weak new passwords", () => {
    expect(passwordProblem("short", "asha@example.org")).toMatch(/10/);
    expect(passwordProblem("asha-is-the-best", "asha@example.org")).toMatch(/email/);
    expect(passwordProblem("aaaaaaaaaaaa", "asha@example.org")).toMatch(/easy/);
    expect(passwordProblem("password123", "asha@example.org")).toMatch(/easy/);
    expect(passwordProblem("mango tembo bahari 42", "asha@example.org")).toBeNull();
    // a very short email name is not a rule: "a@..." must still allow passwords with an "a"
    expect(passwordProblem("mango tembo bahari 42", "a@example.org")).toBeNull();
  });
});
