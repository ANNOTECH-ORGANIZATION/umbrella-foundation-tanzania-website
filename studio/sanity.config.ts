import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { schemaTypes } from "./schemaTypes";
import { TRANSLATABLE, createTranslationAction, languageBadge } from "./actions/translation";
import { viewOnSiteAction } from "./actions/viewOnSite";
import { defaultDocumentNode, structure } from "./structure";
import { LANGS, PAGES, PAGE_TYPES, templateId } from "./structure/pages";

/** "New page" templates that preset the language (and key) for the fixed page documents. */
const pageTemplates = PAGES.flatMap((p) =>
  LANGS.map((lang) => ({
    id: templateId(p.type, lang),
    title: `${p.title} (${lang.toUpperCase()})`,
    schemaType: p.type,
    value: { language: lang, ...("key" in p ? { key: p.key } : {}) },
  })),
);
const isPageTemplate = (id: string) => PAGE_TYPES.includes(id) || pageTemplates.some((t) => t.id === id);

// Payment details are deliberately NOT editable here (decision D-03): see src/config/donation.ts.
export default defineConfig({
  name: "umbrella-foundation-tanzania",
  title: "The Umbrella Foundation Tanzania",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID || "replace-me",
  dataset: process.env.SANITY_STUDIO_DATASET || "production",
  plugins: [structureTool({ structure, defaultDocumentNode })],
  schema: {
    types: schemaTypes,
    templates: (prev) => [...prev, ...pageTemplates],
  },
  document: {
    // Pages are fixed (one per language): no "create new" for them, no duplicate or delete.
    newDocumentOptions: (prev) => prev.filter((t) => !isPageTemplate(t.templateId)),
    actions: (prev, ctx) => {
      let list = prev;
      if (PAGE_TYPES.includes(ctx.schemaType))
        list = list.filter((a) => a.action !== "duplicate" && a.action !== "delete");
      if (TRANSLATABLE.includes(ctx.schemaType)) list = [...list, createTranslationAction];
      if (ctx.schemaType === "story" || PAGE_TYPES.includes(ctx.schemaType))
        list = [...list, viewOnSiteAction];
      return list;
    },
    badges: (prev, ctx) => (TRANSLATABLE.includes(ctx.schemaType) ? [...prev, languageBadge] : prev),
  },
});
