import { defineField } from "sanity";

export const LANGS = [
  { title: "Kiswahili", value: "sw" },
  { title: "English", value: "en" },
];

export const languageField = defineField({
  name: "language",
  title: "Language / Lugha",
  type: "string",
  options: { list: LANGS, layout: "radio", direction: "horizontal" },
  initialValue: "sw",
  validation: (r) => r.required(),
});

export const translationGroupField = defineField({
  name: "translationGroup",
  title: "Translation group",
  description:
    'Links the Kiswahili and English versions. Set automatically: use "Create English version" (or "Create Kiswahili version") in the document menu instead of copying it.',
  type: "string",
  initialValue: () => Math.random().toString(36).slice(2, 10),
  validation: (r) => r.required(),
});

export const imageWithAlt = (name: string, title: string, required = false) =>
  defineField({
    name,
    title,
    type: "image",
    options: { hotspot: true },
    fields: [
      defineField({
        name: "alt",
        title: "Alt text (describe the photo)",
        type: "string",
        validation: (r) => r.required().min(5),
      }),
      defineField({ name: "caption", title: "Caption", type: "string" }),
    ],
    validation: required ? (r) => r.required() : undefined,
  });
