/**
 * Tests for the /api/inquiry Pages Function (R-FRM-01, R-FRM-02, R-FRM-04, R-FRM-06).
 * Network calls (Turnstile, Resend) are replaced with a fake fetch.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { onRequestPost, onRequest } from "./inquiry";

const URL_ = "https://umbrellafoundation.or.tz/api/inquiry";
const good = {
  name: "Amina",
  contact: "amina@example.com",
  type: "volunteer",
  message: "I would like to help in Dodoma.",
  language: "sw",
  website: "",
  "cf-turnstile-response": "token",
};
const env = {
  TURNSTILE_SECRET_KEY: "secret",
  EMAIL_PROVIDER: "resend" as const,
  RESEND_API_KEY: "re_test",
  INQUIRY_TO: "info@example.org",
  INQUIRY_FROM: "Website <web@example.org>",
};

function post(fields: Record<string, string>, e: Record<string, unknown> = env) {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.append(k, v);
  const request = new Request(URL_, { method: "POST", body, headers: { "CF-Connecting-IP": "203.0.113.7" } });
  // Only request and env are used by the handler.
  return (onRequestPost as unknown as (c: { request: Request; env: unknown }) => Promise<Response>)({
    request,
    env: e,
  });
}

const where = (r: Response) => new URL(r.headers.get("Location")!);

let calls: { url: string; init?: RequestInit }[];
function fakeFetch({ human = true, emailOk = true } = {}) {
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.includes("turnstile")) return new Response(JSON.stringify({ success: human }));
      if (url.includes("resend")) return new Response("{}", { status: emailOk ? 200 : 500 });
      throw new Error("unexpected fetch " + url);
    }),
  );
}

beforeEach(() => {
  fakeFetch();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/inquiry", () => {
  it("sends a valid message and redirects to the Swahili contact page (R-FRM-01)", async () => {
    const r = await post(good);
    expect(r.status).toBe(303);
    expect(where(r).pathname).toBe("/sw/mawasiliano/");
    expect(where(r).searchParams.get("form")).toBe("sent");
    const mail = calls.find((c) => c.url.includes("resend"))!;
    const payload = JSON.parse(String(mail.init!.body));
    expect(payload.to).toEqual(["info@example.org"]);
    expect(payload.reply_to).toBe("amina@example.com");
    expect(payload.text).toContain("I would like to help in Dodoma.");
  });

  it("returns English visitors to the English page (R-FRM-06)", async () => {
    const r = await post({ ...good, language: "en", message: "" });
    expect(where(r).pathname).toBe("/en/contact/");
    expect(where(r).searchParams.get("form")).toBe("error");
    expect(where(r).searchParams.get("fields")).toContain("message");
  });

  it("pretends success to bots that fill the honeypot, and sends nothing (R-FRM-02)", async () => {
    const r = await post({ ...good, website: "http://spam.example" });
    expect(where(r).searchParams.get("form")).toBe("sent");
    expect(calls).toHaveLength(0);
  });

  it("rejects a submission without a valid Turnstile token (R-FRM-02)", async () => {
    fakeFetch({ human: false });
    const r = await post(good);
    expect(where(r).searchParams.get("form")).toBe("error");
    expect(where(r).searchParams.get("fields")).toBe("spam");
    expect(calls.some((c) => c.url.includes("resend"))).toBe(false);
  });

  it("rejects without calling Turnstile when the token is missing", async () => {
    const { "cf-turnstile-response": _, ...noToken } = good;
    const r = await post(noToken);
    expect(where(r).searchParams.get("fields")).toBe("spam");
    expect(calls).toHaveLength(0);
  });

  it("reports an error when the email provider fails", async () => {
    fakeFetch({ emailOk: false });
    const r = await post(good);
    expect(where(r).searchParams.get("form")).toBe("error");
  });

  it("reports an error when email is not configured", async () => {
    const r = await post(good, { TURNSTILE_SECRET_KEY: "secret", EMAIL_PROVIDER: "resend" });
    expect(where(r).searchParams.get("form")).toBe("error");
  });

  it("log mode never writes the message content (R-FRM-04)", async () => {
    const log = vi.spyOn(console, "log");
    const r = await post(good, { TURNSTILE_SECRET_KEY: "secret", EMAIL_PROVIDER: "log" });
    expect(where(r).searchParams.get("form")).toBe("sent");
    const logged = log.mock.calls.flat().join(" ");
    expect(logged).not.toContain("Amina");
    expect(logged).not.toContain("Dodoma");
    expect(logged).not.toContain("amina@example.com");
  });

  it("answers other methods with 405", async () => {
    const r = await (onRequest as unknown as () => Promise<Response>)();
    expect(r.status).toBe(405);
    expect(r.headers.get("Allow")).toBe("POST");
  });
});
