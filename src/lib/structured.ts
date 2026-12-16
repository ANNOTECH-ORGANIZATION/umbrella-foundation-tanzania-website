/**
 * schema.org data that search engines read (doc 07 §2). Plain functions, tested in
 * tests/structured.test.ts.
 */
import type { Lang } from "../config/site";
import { site } from "../config/site";
import { routes, t } from "../i18n";

export interface Crumb {
  name: string;
  path: string;
}

/** Home › …trail. `trail` holds the pages after Home, the current page last. */
export function breadcrumbList(lang: Lang, trail: Crumb[], base: URL | string) {
  const all = [{ name: t(lang, "story.breadcrumbHome"), path: routes.home[lang] }, ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: new URL(c.path, base).toString(),
    })),
  };
}

/** The foundation itself. Only its own accounts are "the same as" it; the founder is a Person,
 * and only once the name's spelling is confirmed (Q6). */
export function organization(base: URL | string, registration?: string) {
  const own = site.social.filter((s) => s.owner === "foundation").map((s) => s.url);
  const founderAccounts = site.social.filter((s) => s.owner === "founder").map((s) => s.url);
  return {
    "@context": "https://schema.org",
    "@type": "NGO",
    name: site.name,
    url: new URL("/", base).toString(),
    logo: new URL("/brand/logo.png", base).toString(),
    sameAs: own,
    address: { "@type": "PostalAddress", addressLocality: site.city, addressCountry: site.country },
    ...(registration ? { identifier: registration } : {}),
    ...(site.founder.verified
      ? {
          founder: {
            "@type": "Person",
            name: site.founder.name,
            jobTitle: site.founder.title.en,
            ...(founderAccounts.length ? { sameAs: founderAccounts } : {}),
          },
        }
      : {}),
  };
}
