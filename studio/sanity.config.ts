import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { schemaTypes } from "./schemaTypes";
import { TRANSLATABLE, createTranslationAction, languageBadge } from "./actions/translation";

// Payment details are deliberately NOT editable here (decision D-03): see src/config/donation.ts.
export default defineConfig({
  name: "umbrella-foundation-tanzania",
  title: "The Umbrella Foundation Tanzania",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID || "replace-me",
  dataset: process.env.SANITY_STUDIO_DATASET || "production",
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Content")
          .items([
            S.documentTypeListItem("story").title("Stories / Hadithi"),
            S.documentTypeListItem("siteNotice").title("Site notice / Tangazo"),
            S.divider(),
            S.documentTypeListItem("homePage").title("Home page"),
            S.documentTypeListItem("aboutPage").title("About page"),
            S.documentTypeListItem("getInvolvedPage").title("Get Involved page"),
            S.documentTypeListItem("legalPage").title("Privacy page"),
            S.divider(),
            S.documentTypeListItem("timelineEvent").title("Timeline"),
            S.documentTypeListItem("focusArea").title("Focus areas"),
            S.documentTypeListItem("location").title("Places"),
            S.documentTypeListItem("teamMember").title("Team"),
            S.documentTypeListItem("partner").title("Partners"),
          ]),
    }),
  ],
  schema: { types: schemaTypes },
  document: {
    actions: (prev, ctx) =>
      TRANSLATABLE.includes(ctx.schemaType) ? [...prev, createTranslationAction] : prev,
    badges: (prev, ctx) => (TRANSLATABLE.includes(ctx.schemaType) ? [...prev, languageBadge] : prev),
  },
});
