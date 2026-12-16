#!/usr/bin/env node
/**
 * Post-build checks on dist/ (docs/10-testing-and-acceptance.md).
 *  R-LNG-01  every page exists in /sw/ and /en/
 *  R-LNG-02  every page links to its other-language version
 *  R-SEO-01  title, description, canonical, hreflang and OpenGraph tags on every page;
 *            valid JSON-LD, with Article + BreadcrumbList on story pages
 *  R-SEO-02  sitemap and robots.txt present; story feeds well formed and complete
 *  R-CON-03  the full name "The Umbrella Foundation Tanzania" appears on every page
 *  R-CON-04  no placeholder markers when STRICT_CONTENT=true
 *  R-PERF-02 HTML + CSS + JS per page under 500 KB (images excluded)
 * Exit code 1 on any failure.
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const DIST = new URL("../dist/", import.meta.url).pathname;
const strict = process.env.STRICT_CONTENT === "true";
const failures = [];
const fail = (id, msg) => failures.push(`${id}: ${msg}`);

const walk = (d) =>
  readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk(DIST);
const pages = files.filter(
  (f) => f.endsWith(".html") && !f.endsWith("/404.html") && relative(DIST, f) !== "index.html",
);

const PAIRS = [
  ["sw/", "en/"],
  ["sw/kuhusu/", "en/about/"],
  ["sw/hadithi/", "en/stories/"],
  ["sw/shiriki/", "en/get-involved/"],
  ["sw/mawasiliano/", "en/contact/"],
  ["sw/faragha/", "en/privacy/"],
];
for (const [a, b] of PAIRS) {
  if (!existsSync(join(DIST, a, "index.html"))) fail("R-LNG-01", `missing /${a}`);
  if (!existsSync(join(DIST, b, "index.html"))) fail("R-LNG-01", `missing /${b}`);
}

for (const f of pages) {
  const html = readFileSync(f, "utf8");
  const path = "/" + relative(DIST, f).replace(/index\.html$/, "");
  const has = (re) => re.test(html);
  if (!has(/<title>[^<]{3,}<\/title>/)) fail("R-SEO-01", `${path} has no <title>`);
  if (!has(/<meta name="description" content="[^"]{10,}"/)) fail("R-SEO-01", `${path} has no description`);
  if (!has(/<link rel="canonical"/)) fail("R-SEO-01", `${path} has no canonical`);
  if (!has(/hreflang="sw"/) || !has(/hreflang="en"/)) fail("R-SEO-01", `${path} lacks hreflang alternates`);
  if (!has(/<meta property="og:image"/)) fail("R-SEO-01", `${path} has no og:image`);
  if (!has(/class="lang" href="\/(sw|en)\//)) fail("R-LNG-02", `${path} has no language toggle`);
  if (!html.includes("The Umbrella Foundation Tanzania"))
    fail("R-CON-03", `${path} never states the full name`);
  if (strict && html.includes("data-placeholder")) fail("R-CON-04", `${path} contains placeholder content`);

  // Structured data must be valid JSON; story pages carry an Article and a BreadcrumbList (R-SEO-01).
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    try {
      return JSON.parse(m[1]);
    } catch {
      fail("R-SEO-01", `${path} has invalid JSON-LD`);
      return {};
    }
  });
  const isStory = /^\/(sw\/hadithi|en\/stories)\/(?!mahali\/|place\/)[^/]+\/$/.test(path);
  if (isStory) {
    const types = ld.map((d) => d["@type"]);
    if (!types.includes("Article")) fail("R-SEO-01", `${path} has no Article structured data`);
    if (!types.includes("BreadcrumbList")) fail("R-SEO-01", `${path} has no BreadcrumbList structured data`);
    if (!has(/<meta property="og:type" content="article"/))
      fail("R-SEO-01", `${path} og:type is not article`);
  }

  // Page weight: HTML + referenced local CSS/JS (images excluded).
  let bytes = Buffer.byteLength(html);
  for (const m of html.matchAll(/(?:src|href)="(\/_astro\/[^"]+\.(?:js|css))"/g)) {
    const p = join(DIST, m[1]);
    if (existsSync(p)) bytes += statSync(p).size;
  }
  if (bytes > 500 * 1024) fail("R-PERF-02", `${path} weighs ${(bytes / 1024).toFixed(0)} KB without images`);
}

if (!files.some((f) => f.endsWith("sitemap-index.xml"))) fail("R-SEO-02", "sitemap-index.xml missing");

// Story feeds: present, well formed, and listing exactly the story pages of that language.
for (const [lang, dir] of [
  ["sw", "sw/hadithi"],
  ["en", "en/stories"],
]) {
  const feed = join(DIST, dir, "rss.xml");
  if (!existsSync(feed)) {
    fail("feeds", `/${dir}/rss.xml missing`);
    continue;
  }
  const xml = readFileSync(feed, "utf8");
  if (!xml.startsWith("<?xml") || !xml.includes("</rss>"))
    fail("feeds", `/${dir}/rss.xml is not well formed`);
  const linked = new Set([...xml.matchAll(/<link>([^<]+)<\/link>/g)].map((m) => new URL(m[1]).pathname));
  const storyPages = pages
    .map((f) => "/" + relative(DIST, f).replace(/index\.html$/, ""))
    .filter((p) => p.startsWith(`/${dir}/`) && !/\/(mahali|place)\//.test(p) && p !== `/${dir}/`);
  for (const p of storyPages) if (!linked.has(p)) fail("feeds", `${lang} feed is missing ${p}`);
}
if (!existsSync(join(DIST, "robots.txt"))) fail("R-SEO-02", "robots.txt missing");

const placeholders = pages.filter((f) => readFileSync(f, "utf8").includes("data-placeholder")).length;
console.log(
  `verify-build: ${pages.length} pages checked${strict ? " (strict)" : `, ${placeholders} still show placeholders`}`,
);
if (failures.length) {
  console.error(failures.map((x) => "  ✗ " + x).join("\n"));
  process.exit(1);
}
console.log("verify-build: all checks passed");
