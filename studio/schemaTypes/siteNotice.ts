import { defineField, defineType } from "sanity";
import { languageField } from "./shared";

/**
 * Site-wide notice under the header (docs/08 runbook: "Someone reports a fake account or
 * number"). Make one per language. Only the newest active notice per language is shown.
 */
export const siteNotice = defineType({
  name: "siteNotice",
  title: "Site notice / Tangazo",
  type: "document",
  fields: [
    languageField,
    defineField({
      name: "active",
      title: "Show on the website",
      description: "Untick to remove the notice. Publishing rebuilds the site in about 2 minutes.",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "level",
      title: "Type",
      type: "string",
      initialValue: "warning",
      options: {
        list: [
          { title: "Warning (yellow): fraud, fake accounts", value: "warning" },
          { title: "Information (blue)", value: "info" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "message",
      title: "Message",
      description:
        'One or two short sentences. Example: "An Instagram account called @umbrella_tz_help is not ours. We only collect donations through the M-Pesa number on this website."',
      type: "text",
      rows: 3,
      validation: (r) => r.required().min(10).max(280),
    }),
    defineField({
      name: "from",
      title: "Show from (and the date printed on the notice)",
      type: "date",
      initialValue: () => new Date().toISOString().slice(0, 10),
      validation: (r) => r.required(),
    }),
    defineField({
      name: "until",
      title: "Show until (optional)",
      description: "Leave empty to show it until you untick “Show on the website”.",
      type: "date",
      validation: (r) =>
        r.custom((until, ctx) => {
          const from = (ctx.document as { from?: string } | undefined)?.from;
          return !until || !from || until >= from ? true : "The end date is before the start date.";
        }),
    }),
    defineField({ name: "linkUrl", title: "Link (optional)", type: "url" }),
    defineField({ name: "linkText", title: "Link text (optional)", type: "string" }),
  ],
  preview: {
    select: { title: "message", lang: "language", active: "active", from: "from" },
    prepare: ({ title, lang, active, from }) => ({
      title,
      subtitle: `${String(lang ?? "").toUpperCase()} · ${active ? "shown" : "hidden"} · from ${from ?? "?"}`,
    }),
  },
});
