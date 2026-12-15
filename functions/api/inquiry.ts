/**
 * POST /api/inquiry: Cloudflare Pages Function for the contact form.
 * Flow: honeypot + validation, Turnstile check, email to the foundation inbox,
 * then a 303 redirect back to the form. Stores nothing (R-FRM-04).
 * Rate limiting is a Cloudflare rule on this path (docs/05 §2).
 */
import { parseInquiry, formatEmail } from "../../src/lib/inquiry";

interface Env {
  TURNSTILE_SECRET_KEY: string;
  EMAIL_PROVIDER?: "resend" | "log";
  RESEND_API_KEY?: string;
  INQUIRY_TO?: string;
  INQUIRY_FROM?: string;
}

const CONTACT_PATH = { sw: "/sw/mawasiliano/", en: "/en/contact/" } as const;

function back(
  request: Request,
  lang: "sw" | "en",
  status: "sent" | "error",
  errors: string[] = [],
): Response {
  const url = new URL(CONTACT_PATH[lang], request.url);
  url.searchParams.set("form", status);
  if (errors.length) url.searchParams.set("fields", errors.join(","));
  url.hash = "form";
  return Response.redirect(url.toString(), 303);
}

async function verifyTurnstile(token: string, secret: string, ip: string | null): Promise<boolean> {
  if (!token || !secret) return false;
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

async function sendEmail(
  env: Env,
  mail: { subject: string; text: string; replyTo?: string },
): Promise<boolean> {
  if ((env.EMAIL_PROVIDER ?? "log") === "log") {
    // Preview environments: log that a message arrived, never its content.
    console.log(`[inquiry] received (EMAIL_PROVIDER=log), subject length ${mail.subject.length}`);
    return true;
  }
  if (!env.RESEND_API_KEY || !env.INQUIRY_TO || !env.INQUIRY_FROM) {
    console.error("[inquiry] email not configured");
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.INQUIRY_FROM,
      to: [env.INQUIRY_TO],
      subject: mail.subject,
      text: mail.text,
      reply_to: mail.replyTo,
    }),
  });
  if (!res.ok) console.error(`[inquiry] email provider returned ${res.status}`);
  return res.ok;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let form: Record<string, unknown>;
  try {
    form = Object.fromEntries((await request.formData()).entries());
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const lang = form.language === "en" ? "en" : "sw";

  const parsed = parseInquiry(form);
  if (!parsed.ok) {
    // Silently "succeed" for bots that fill the honeypot, so they learn nothing.
    if (parsed.errors.includes("spam")) return back(request, lang, "sent");
    return back(request, lang, "error", parsed.errors);
  }

  const human = await verifyTurnstile(
    String(form["cf-turnstile-response"] ?? ""),
    env.TURNSTILE_SECRET_KEY,
    request.headers.get("CF-Connecting-IP"),
  );
  if (!human) return back(request, lang, "error", ["spam"]);

  const sent = await sendEmail(env, formatEmail(parsed.value, request.headers.get("Referer") ?? request.url));
  return back(request, lang, sent ? "sent" : "error");
};

export const onRequest: PagesFunction<Env> = async () =>
  new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
