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
 *  R-PERF-02 HTML + CSS + JS per page under 500 KB (images excluded); each image file ≤ 200 KB
 *  R-OPS-03  every page has a <meta> CSP whose script-src lists the hash of each inline
 *             script and does not allow 'unsafe-inline' (astro.config.mjs, security.csp);
 *  R-OPS-03  security headers present, CSP strict, and CSP allows every external
 *            script, image and frame the pages load
 * Exit code 1 on any failure.
 */
import { fileURLToPath } from "node:url";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { posix } from "node:path";
const { join, relative } = posix;
import { createHash } from "node:crypto";

// Forward slashes on every OS, so page paths match URLs (Windows paths use backslashes).
const DIST = fileURLToPath(new URL("../dist/", import.meta.url)).replaceAll("\\", "/");
const strict = process.env.STRICT_CONTENT === "true";
const failures = [];
const fail = (id, msg) => failures.push(`${id}: ${msg}`);

const walk = (d) =>
  readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk(DIST);
const { site } = await import("../src/config/site.ts");
const founderAccounts = site.social.filter((s) => s.owner !== "foundation").map((s) => s.url);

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
  // Every page below a language's home has breadcrumbs: Home of that language first, this page last.
  const home = path.match(/^\/(sw|en)\/$/);
  const inLang = path.match(/^\/(sw|en)\/./);
  if (inLang && !home) {
    const crumbs = ld.find((d) => d["@type"] === "BreadcrumbList")?.itemListElement ?? [];
    const urls = crumbs.map((c) => new URL(c.item).pathname);
    if (!crumbs.length) fail("R-SEO-01", `${path} has no BreadcrumbList structured data`);
    else if (urls[0] !== `/${inLang[1]}/` || urls.at(-1) !== path)
      fail("R-SEO-01", `${path} breadcrumbs go ${urls.join(" › ")}, not from its home to itself`);
  }
  // The organization is "the same as" its own accounts only, never the founder's (doc 07 §2).
  for (const org of ld.filter((d) => d["@type"] === "NGO" && d.sameAs))
    for (const url of org.sameAs)
      if (founderAccounts.includes(url))
        fail("R-SEO-01", `${path} lists the founder's account ${url} as the foundation's own`);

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

// R-PERF-02: no image shipped with the site over 200 KB (admin photos are shrunk on upload and checked at Publish, doc 12).
for (const f of files.filter((f) => /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(f))) {
  const kb = statSync(f).size / 1024;
  if (kb > 200) fail("R-PERF-02", `/${relative(DIST, f)} is ${kb.toFixed(0)} KB (budget 200 KB)`);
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

// Review copy (PUBLIC_REVIEW_BUILD=true): every page says it is a test version and is kept
// out of search engines, and the M-Pesa number is masked unless verified. Any other build
// carries none of these, so a review marker can never reach the real site.
{
  const reviewBuild = process.env.PUBLIC_REVIEW_BUILD === "true";
  const robots = existsSync(join(DIST, "robots.txt")) ? readFileSync(join(DIST, "robots.txt"), "utf8") : "";
  if (reviewBuild && !/^Disallow: \/$/m.test(robots))
    fail("review", "robots.txt does not block search engines");
  if (!reviewBuild && /^Disallow: \/$/m.test(robots)) fail("review", "robots.txt blocks the whole site");
  for (const f of pages) {
    const html = readFileSync(f, "utf8");
    const rel = "/" + relative(DIST, f);
    const noindex = /<meta name="robots" content="noindex/.test(html);
    const banner = html.includes('class="review-banner"');
    if (reviewBuild && !(noindex && banner))
      fail("review", `${rel}: missing the test-version banner or noindex`);
    if (!reviewBuild && (noindex || banner)) fail("review", `${rel}: has a review-copy marker`);
    const number = html.match(/id="mpesa-number"[^>]*>\s*([^<]*)/)?.[1] ?? "";
    if (reviewBuild && html.includes("data-placeholder") && /\d{3}/.test(number))
      fail("review", `${rel}: unverified M-Pesa number shown in full`);
  }
}

// R-OPS-03: security headers on every page, a strict CSP, and a CSP that allows what pages load.
const headersFile = join(DIST, "_headers");
if (!existsSync(headersFile)) fail("R-OPS-03", "_headers missing from the build");
else {
  const block = readFileSync(headersFile, "utf8")
    .split(/\n(?=\S)/)
    .find((b) => b.startsWith("/*"));
  const headers = Object.fromEntries(
    (block ?? "")
      .split("\n")
      .slice(1)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => [l.slice(0, l.indexOf(":")).toLowerCase(), l.slice(l.indexOf(":") + 1).trim()]),
  );
  const need = {
    "strict-transport-security": /max-age=\d{8,}/,
    "x-content-type-options": /^nosniff$/,
    "referrer-policy": /strict-origin-when-cross-origin|no-referrer/,
    "x-frame-options": /^DENY$/,
    "permissions-policy": /camera=\(\)/,
    "content-security-policy": /default-src 'self'/,
  };
  for (const [h, re] of Object.entries(need)) {
    if (!headers[h]) fail("R-OPS-03", `/* is missing ${h}`);
    else if (!re.test(headers[h])) fail("R-OPS-03", `${h} is weak: ${headers[h]}`);
  }
  const csp = Object.fromEntries(
    (headers["content-security-policy"] ?? "")
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter((d) => d[0])
      .map(([k, ...v]) => [k, v]),
  );
  if ((csp["script-src"] ?? []).includes("'unsafe-eval'")) fail("R-OPS-03", "CSP allows unsafe-eval");
  if (!(csp["frame-ancestors"] ?? []).includes("'none'"))
    fail("R-OPS-03", "CSP frame-ancestors is not 'none'");
  if (!(csp["object-src"] ?? []).includes("'none'")) fail("R-OPS-03", "CSP object-src is not 'none'");
  if (!(csp["form-action"] ?? []).includes("'self'")) fail("R-OPS-03", "CSP form-action is not 'self'");

  // Every external script, image and frame a page loads must be allowed by the CSP.
  const allowed = (dir, url) => {
    const list = csp[dir] ?? csp["default-src"] ?? [];
    const origin = new URL(url).origin;
    return list.some(
      (src) => src === origin || src === `${origin}/` || (src.endsWith("/") && url.startsWith(src)),
    );
  };
  for (const f of pages) {
    const html = readFileSync(f, "utf8");
    const path = "/" + relative(DIST, f).replace(/index\.html$/, "");
    for (const m of html.matchAll(/<script[^>]+src="(https?:[^"]+)"/g))
      if (!allowed("script-src", m[1]))
        fail("R-OPS-03", `${path} loads script ${m[1]} not allowed by the CSP`);
    for (const m of html.matchAll(/<img[^>]+src="(https?:[^"]+)"/g))
      if (!allowed("img-src", m[1])) fail("R-OPS-03", `${path} loads image ${m[1]} not allowed by the CSP`);
    for (const m of html.matchAll(/<iframe[^>]+src="(https?:[^"]+)"/g))
      if (!allowed("frame-src", m[1])) fail("R-OPS-03", `${path} embeds ${m[1]} not allowed by the CSP`);

    // The page's own <meta> policy: inline scripts run only by hash.
    const meta = html.match(/<meta http-equiv="content-security-policy" content="([^"]+)"/i);
    if (!meta) {
      fail("R-OPS-03", `${path} has no <meta> Content Security Policy`);
      continue;
    }
    const scriptSrc = (meta[1].match(/script-src ([^;]+)/) ?? [])[1]?.split(/\s+/) ?? [];
    if (!scriptSrc.length) fail("R-OPS-03", `${path} <meta> CSP has no script-src`);
    if (scriptSrc.includes("'unsafe-inline'")) fail("R-OPS-03", `${path} <meta> CSP allows inline scripts`);
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
      const type = (m[1].match(/type="([^"]+)"/) ?? [])[1];
      if (type && type !== "module" && type !== "text/javascript") continue; // data, e.g. JSON-LD
      const hash = `'sha256-${createHash("sha256").update(m[2]).digest("base64")}'`;
      if (!scriptSrc.includes(hash))
        fail("R-OPS-03", `${path} has an inline script the CSP does not list: ${m[2].slice(0, 60)}`);
    }
  }
}

const placeholders = pages.filter((f) => readFileSync(f, "utf8").includes("data-placeholder")).length;
console.log(
  `verify-build: ${pages.length} pages checked${strict ? " (strict)" : `, ${placeholders} still show placeholders`}`,
);
if (failures.length) {
  console.error(failures.map((x) => "  ✗ " + x).join("\n"));
  process.exit(1);
}
console.log("verify-build: all checks passed");
