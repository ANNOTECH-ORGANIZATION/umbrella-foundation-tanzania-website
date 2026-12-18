# 07. Performance, SEO and accessibility

## 1. Performance budget (checked in CI)

| Metric | Budget | How it is checked |
| --- | --- | --- |
| Page weight without images | < 500 KB (target < 150 KB) | Lighthouse CI budget |
| Each image as served | ≤ 200 KB, WebP or AVIF, lazy-loaded below the fold | Build script + Lighthouse |
| JavaScript | < 30 KB total on any page (Turnstile excluded) | Lighthouse CI budget (`resource-summary:script:size` ≤ 30 KB) |
| Load on throttled 3G, mid-range Android | < 3 s for Home and Get Involved (Largest Contentful Paint) | Lighthouse "Slow 3G / Moto G" profile in CI + one real-phone test before launch |
| Lighthouse performance score | ≥ 90 mobile | Lighthouse CI |

How:

- Static HTML from the edge, CSS inlined for the first screen
- System font stack (no web font download) [DECIDE D-10: one subsetted brand font if the logo needs it]
- Photos shrunk to WebP in the admin's browser (1200 px, plus an 800 px copy that phones
  get), with explicit width/height to stop layout shift; Publish refuses a photo over 600 KB
- No video files; link out to TikTok/Instagram posts, no autoplay embeds
- Photos come from the site itself (`/media/`), so no extra connection; the Home hero photo loads with high priority on wide screens, and phones, which do not
  show it, do not download it; image heights follow each photo's real proportions (no layout shift)
- Prefetch only on hover/tap, not on load

## 2. SEO and sharing

- `<title>` and meta description per page and language, from the admin or i18n files
- `hreflang` links between `/sw/` and `/en/` versions, plus `x-default` → `/sw/`
- Canonical URL on every page
- OpenGraph and Twitter card tags per page (title, summary, image 1200×630) so WhatsApp,
  Instagram and Facebook previews look right; stories use their main image
- `sitemap.xml` (both languages) and `robots.txt`
- RSS feed of stories per language (`/sw/hadithi/rss.xml`, `/en/stories/rss.xml`), linked from
  every page's `<head>` and from the stories page, for partners, journalists and feed readers
- JSON-LD on each story: `Article` (headline, date, place, image, publisher) and
  `BreadcrumbList` (Home › Stories › story), with `og:type` `article`. Checked by `pnpm verify`
- JSON-LD `NGO` (schema.org Organization subtype) on Home: name "The Umbrella Foundation
  Tanzania", URL, logo, `sameAs` official accounts, address (city), and
  registration number **only once verified**
  `sameAs` lists only the foundation's own accounts; the founder appears as a `Person`
  (with their own accounts) only once the name's spelling is confirmed (Q6)
- JSON-LD `BreadcrumbList` on every page below a language's home (Home › page, or
  Home › Stories › region / story), checked by `pnpm verify`
- Goal: a search for "The Umbrella Foundation Tanzania" returns this site first (R-SEO-03).
  Helped by the founder's bio links and the foundation Instagram linking to the site.

## 3. Accessibility (WCAG 2.2 AA)

- Colour contrast at least 4.5:1 for text
- Every image has alt text in the page's language (Publish in the admin requires it)
- Keyboard: all links and form controls reachable, visible focus outline; a skip link first;
  a focused element is never hidden under the sticky header or the phone's bottom bar
  (`scroll-padding` on `<html>`, WCAG 2.2 2.4.11). Checked by `pnpm qa` on every page
- Form: labels on every field, errors in text (not colour only), linked with `aria-describedby`
- `lang="sw"` or `lang="en"` on `<html>`; mixed-language phrases marked up
- Tap targets at least 44×44 px (links inside sentences exempt; a story card opens from anywhere on
  the card). Checked by `pnpm qa` on every page
- Respect `prefers-reduced-motion`
- High-contrast modes (`forced-colors`, e.g. Windows Contrast themes): every shape that carries
  meaning keeps a border, above all the payee name to check before paying. Checked by `pnpm qa`
- Checked with axe in CI and a manual screen-reader pass (TalkBack on Android) before launch
