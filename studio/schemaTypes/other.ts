import { defineField, defineType } from "sanity";
import { imageWithAlt, languageField, translationGroupField } from "./shared";
import { linkProblem } from "../lib/links";

export const focusArea = defineType({
  name: "focusArea",
  title: "Focus area",
  type: "document",
  fields: [
    languageField,
    translationGroupField,
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: "title" },
      validation: (r) => r.required(),
    }),
    defineField({ name: "description", type: "text", rows: 2 }),
    defineField({ name: "order", type: "number", validation: (r) => r.required() }),
  ],
  preview: { select: { title: "title", subtitle: "language" } },
});

export const location = defineType({
  name: "location",
  title: "Place",
  type: "document",
  fields: [
    defineField({ name: "region", type: "string", validation: (r) => r.required() }),
    defineField({ name: "district", type: "string" }),
    defineField({
      name: "slug",
      type: "slug",
      options: { source: (d: any) => `${d.region}-${d.district ?? ""}` },
      validation: (r) => r.required(),
    }),
  ],
  preview: { select: { title: "region", subtitle: "district" } },
});

export const timelineEvent = defineType({
  name: "timelineEvent",
  title: "Timeline event",
  type: "document",
  fields: [
    languageField,
    translationGroupField,
    defineField({ name: "date", type: "date", validation: (r) => r.required() }),
    defineField({
      name: "datePrecision",
      type: "string",
      initialValue: "day",
      options: { list: ["day", "month", "year"], layout: "radio" },
    }),
    defineField({ name: "title", type: "string", validation: (r) => r.required() }),
    defineField({ name: "description", type: "text", rows: 2 }),
    defineField({
      name: "proofUrl",
      title: "Proof link (optional)",
      description:
        "The link to one post or document, e.g. the organiser's Instagram post. Not just instagram.com.",
      type: "url",
      validation: (r) => r.uri({ scheme: ["https"] }).custom((v) => linkProblem(v) ?? true),
    }),
  ],
  preview: { select: { title: "title", subtitle: "date" } },
});

export const teamMember = defineType({
  name: "teamMember",
  title: "Team member",
  type: "document",
  fields: [
    defineField({ name: "name", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "role",
      type: "object",
      fields: [
        { name: "sw", type: "string" },
        { name: "en", type: "string" },
      ],
    }),
    defineField({
      name: "bio",
      type: "object",
      fields: [
        { name: "sw", type: "text" },
        { name: "en", type: "text" },
      ],
    }),
    imageWithAlt("photo", "Photo"),
    defineField({
      name: "consentToPublish",
      title: "Agreed to be shown on the website",
      type: "boolean",
      initialValue: false,
    }),
    defineField({ name: "order", type: "number" }),
  ],
});

export const partner = defineType({
  name: "partner",
  title: "Partner",
  type: "document",
  fields: [
    defineField({ name: "name", type: "string", validation: (r) => r.required() }),
    defineField({ name: "url", type: "url" }),
    imageWithAlt("logo", "Logo"),
    defineField({
      name: "permissionConfirmed",
      title: "Written permission to show name and logo",
      type: "boolean",
      initialValue: false,
    }),
    defineField({ name: "since", type: "date" }),
  ],
});

const page = (name: string, title: string, fields: any[]) =>
  defineType({
    name,
    title,
    type: "document",
    fields: [languageField, ...fields],
    preview: {
      select: { subtitle: "language" },
      prepare: ({ subtitle }) => ({ title, subtitle: subtitle?.toUpperCase() }),
    },
  });

export const homePage = page("homePage", "Home page", [
  defineField({
    name: "mission",
    title: "Mission (one sentence)",
    type: "text",
    rows: 2,
    validation: (r) => r.required(),
  }),
  imageWithAlt("heroImage", "Hero photo"),
]);

export const aboutPage = page("aboutPage", "About page", [
  defineField({ name: "origin", title: "How it started", type: "array", of: [{ type: "block" }] }),
  defineField({ name: "founderBio", type: "text", rows: 4 }),
  imageWithAlt("founderImage", "Founder photo"),
  defineField({ name: "mission", type: "text", rows: 2 }),
  defineField({ name: "vision", type: "text", rows: 2 }),
]);

export const getInvolvedPage = page("getInvolvedPage", "Get Involved page", [
  defineField({ name: "donateIntro", type: "text", rows: 2 }),
  defineField({ name: "volunteerText", type: "text", rows: 3 }),
  defineField({ name: "partnerText", type: "text", rows: 3 }),
  defineField({ name: "partnerBenefits", type: "array", of: [{ type: "string" }] }),
]);

export const legalPage = page("legalPage", "Privacy page", [
  defineField({ name: "key", type: "string", initialValue: "privacy", readOnly: true }),
  defineField({ name: "title", type: "string" }),
  defineField({ name: "body", type: "array", of: [{ type: "block" }] }),
  defineField({ name: "lastReviewed", type: "date" }),
  defineField({ name: "reviewedBy", type: "string" }),
]);
