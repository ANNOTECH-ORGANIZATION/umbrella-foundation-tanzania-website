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
    "Same value on the Kiswahili and English versions of this item. Copy it from the other version.",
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
