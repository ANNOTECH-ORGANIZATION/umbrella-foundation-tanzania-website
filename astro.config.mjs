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
  // A <meta> Content Security Policy per page: inline scripts run only if their hash is listed
  // (no 'unsafe-inline' for scripts). public/_headers keeps the rest of the policy (doc 06).
  security: {
    csp: {
      scriptDirective: {
        resources: ["'self'", "https://challenges.cloudflare.com", "https://static.cloudflareinsights.com"],
      },
      // style="" attributes are used in the markup; styles cannot run code.
      styleDirective: { resources: ["'self'", "'unsafe-inline'"] },
    },
  },
  integrations: [
    sitemap({
      i18n: { defaultLocale: "sw", locales: { sw: "sw-TZ", en: "en" } },
      filter: (page) => !page.includes("/404"),
    }),
  ],
});
