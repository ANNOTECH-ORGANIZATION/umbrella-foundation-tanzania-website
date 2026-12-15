// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

const site = process.env.PUBLIC_SITE_URL || "https://umbrellafoundation.or.tz";

export default defineConfig({
  site,
  output: "static",
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "always" },
  compressHTML: true,
  integrations: [
    sitemap({
      i18n: { defaultLocale: "sw", locales: { sw: "sw-TZ", en: "en" } },
      filter: (page) => !page.includes("/404"),
    }),
  ],
});
