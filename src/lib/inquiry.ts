/**
 * Inquiry form validation and email formatting. Pure functions shared by the
 * Cloudflare Pages Function (functions/api/inquiry.ts) and the unit tests.
 * Nothing here stores data (R-FRM-04).
 */
export const INQUIRY_TYPES = ["donor", "volunteer", "partner", "media", "other"] as const;
export type InquiryType = (typeof INQUIRY_TYPES)[number];

export interface Inquiry {
  name: string;
  contact: string;
  type: InquiryType;
  message: string;
  language: "sw" | "en";
}

export type FieldError = "name" | "contact" | "type" | "message" | "language" | "spam";

const PHONE = /^\+?[0-9][0-9 ()-]{6,18}[0-9]$/;
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,255}\.[a-z]{2,}$/i;

// Control characters except tab, newline and carriage return.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

// Strips control characters from visitor input and caps its length.
const clean = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(CONTROL, "")
        .trim()
        .slice(0, max + 1)
    : "";

export function parseInquiry(
  form: Record<string, unknown>,
): { ok: true; value: Inquiry } | { ok: false; errors: FieldError[] } {
  const errors: FieldError[] = [];
  // Honeypot: a hidden field humans never fill in.
  if (clean(form.website, 200) !== "") return { ok: false, errors: ["spam"] };

  const name = clean(form.name, 80);
  const contact = clean(form.contact, 120);
  const type = clean(form.type, 20) as InquiryType;
  const message = clean(form.message, 2000);
  const language = clean(form.language, 2) === "en" ? "en" : clean(form.language, 2) === "sw" ? "sw" : null;

  if (name.length < 2 || name.length > 80) errors.push("name");
  if (!(PHONE.test(contact) || EMAIL.test(contact))) errors.push("contact");
  if (!INQUIRY_TYPES.includes(type)) errors.push("type");
  if (message.length < 10 || message.length > 2000) errors.push("message");
  if (!language) errors.push("language");

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { name, contact, type, message, language: language! } };
}

export const isEmail = (contact: string) => EMAIL.test(contact);

/** Strips CR/LF so user input can never inject email headers. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ");

export function formatEmail(
  q: Inquiry,
  pageUrl: string,
): { subject: string; text: string; replyTo?: string } {
  return {
    subject: oneLine(`[Website] ${q.type}: ${q.name}`).slice(0, 150),
    replyTo: isEmail(q.contact) ? q.contact : undefined,
    text: [
      `Type: ${q.type}`,
      `Name: ${q.name}`,
      `Contact: ${q.contact}`,
      `Page language: ${q.language}`,
      `Sent from: ${pageUrl}`,
      "",
      q.message,
      "",
      "--",
      "Sent by the website contact form. The website does not store this message; this email is the only copy.",
    ].join("\n"),
  };
}
