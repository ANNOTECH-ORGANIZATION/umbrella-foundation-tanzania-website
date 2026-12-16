import { defineField, defineType } from "sanity";
import { imageWithAlt, languageField, translationGroupField } from "./shared";
import { linkProblem } from "../lib/links";
import { todayTZ } from "../lib/storyChecklist";

/** docs/04-content-model.md §2. Publishing is blocked without consent and approver (BRD §6). */
export const story = defineType({
  name: "story",
  title: "Story / Hadithi",
  type: "document",
  groups: [
    { name: "facts", title: "Facts", default: true },
    { name: "story", title: "Story" },
    { name: "consent", title: "Consent & approval" },
  ],
  fields: [
    { ...languageField, group: "facts" },
    { ...translationGroupField, group: "facts" },
    defineField({ name: "title", type: "string", group: "facts", validation: (r) => r.required().max(90) }),
    defineField({
      name: "slug",
      type: "slug",
      group: "facts",
      options: { source: "title", maxLength: 80 },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "date",
      title: "Date of the activity",
      type: "date",
      group: "facts",
      validation: (r) =>
        r
          .required()
          .custom((v) =>
            typeof v === "string" && v > todayTZ()
              ? "Use the day it happened: this date is in the future."
              : true,
          ),
    }),
    defineField({
      name: "focusArea",
      type: "reference",
      to: [{ type: "focusArea" }],
      group: "facts",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "location",
      title: "Place",
      type: "reference",
      to: [{ type: "location" }],
      group: "facts",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "summary",
      type: "text",
      rows: 3,
      group: "facts",
      validation: (r) => r.required().max(200),
    }),
    defineField({
      name: "whatWasDone",
      title: "What was done",
      type: "text",
      rows: 3,
      group: "facts",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "fundedBy",
      title: "Who funded it",
      type: "string",
      group: "facts",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "outcome",
      title: "Outcome",
      description: "No money totals unless they match the foundation's records.",
      type: "text",
      rows: 3,
      group: "facts",
      validation: (r) => r.required(),
    }),
    { ...imageWithAlt("mainImage", "Main photo", true), group: "story" },
    defineField({
      name: "body",
      type: "array",
      of: [
        {
          type: "block",
          styles: [
            { title: "Normal", value: "normal" },
            { title: "Heading", value: "h2" },
          ],
        },
      ],
      group: "story",
    }),
    defineField({
      name: "gallery",
      type: "array",
      of: [imageWithAlt("photo", "Photo")],
      validation: (r) => r.max(6),
      group: "story",
    }),
    defineField({
      name: "sourcePostUrl",
      title: "Original TikTok/Instagram post (full link)",
      description: "Open the post, tap Share → Copy link, and paste it here. Not just instagram.com.",
      type: "url",
      validation: (r) => r.uri({ scheme: ["https"] }).custom((v) => linkProblem(v) ?? true),
      group: "story",
    }),
    defineField({
      name: "beneficiaryNaming",
      title: "How people are named",
      type: "string",
      group: "consent",
      initialValue: "firstName",
      options: {
        list: [
          { title: "First name only", value: "firstName" },
          { title: "Initials", value: "initials" },
          { title: "Full name (with consent)", value: "fullNameWithConsent" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "consentConfirmed",
      title: "Written consent is on file (parent/guardian for anyone under 18)",
      type: "boolean",
      group: "consent",
      initialValue: false,
      validation: (r) =>
        r.custom((v) =>
          v === true
            ? true
            : "Tick only when written consent is on file. The story cannot be published without it.",
        ),
    }),
    defineField({
      name: "consentNote",
      title: "Where the consent form is kept (never upload it)",
      type: "string",
      group: "consent",
    }),
    defineField({
      name: "approvedBy",
      title: "Approved by",
      type: "string",
      group: "consent",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "approvedOn",
      title: "Approved on",
      type: "date",
      group: "consent",
      validation: (r) => r.required(),
    }),
  ],
  orderings: [
    { title: "Activity date, newest", name: "dateDesc", by: [{ field: "date", direction: "desc" }] },
  ],
  preview: {
    select: { title: "title", subtitle: "language", media: "mainImage" },
    prepare: ({ title, subtitle, media }) => ({ title, subtitle: subtitle?.toUpperCase(), media }),
  },
});
