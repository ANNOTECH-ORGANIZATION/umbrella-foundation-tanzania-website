#!/usr/bin/env node
/**
 * Browser QA on the built site (docs/10-testing-and-acceptance.md). Serves dist/,
 * opens every page in Chromium on a phone-sized screen and checks:
 *  R-A11Y-01  no critical, serious or moderate axe violations (WCAG 2.2 A/AA and
 *             axe best-practice rules, doc 07)
 *  links      every internal link and image on the page resolves (no 404s)
 *  R-LNG-02   the language toggle opens the matching page in the other language
 *  R-DON-01   a Donate link is on every page
 * Run after `pnpm build`. Exit code 1 on any failure.
 */
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join, extname, relative } from "node:path";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const DIST = new URL("../dist/", import.meta.url).pathname;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".ico": "image/x-icon",
};

function resolve(urlPath) {
  const p = join(DIST, decodeURIComponent(urlPath.split("?")[0]));
  if (existsSync(p) && statSync(p).isFile()) return p;
  if (existsSync(join(p, "index.html"))) return join(p, "index.html");
  return null;
}

const server = createServer((req, res) => {
  const file = resolve(req.url);
  if (!file) {
    res.writeHead(404, { "content-type": "text/html" });
    return res.end(readFileSync(join(DIST, "404.html")));
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const walk = (d) =>
  readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const pages = walk(DIST)
  .filter((f) => f.endsWith("/index.html") && relative(DIST, f) !== "index.html")
  .map((f) => "/" + relative(DIST, f).replace(/index\.html$/, ""));

const failures = [];
const fail = (id, msg) => failures.push(`${id}: ${msg}`);
const checked = new Map(); // url -> status

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
const context = await browser.newContext({
  viewport: { width: 412, height: 915 },
  isMobile: true,
  hasTouch: true,
});
// Turnstile loads from Cloudflare; it is not part of the site and is blocked here.
await context.route(/challenges\.cloudflare\.com/, (r) => r.abort());

for (const path of pages) {
  const page = await context.newPage();
  const res = await page.goto(BASE + path, { waitUntil: "load" });
  if (!res || res.status() !== 200) {
    fail("links", `${path} returned ${res?.status()}`);
    await page.close();
    continue;
  }

  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .exclude("iframe")
    .analyze();
  for (const v of axe.violations.filter((v) => v.impact !== "minor")) {
    fail(
      "R-A11Y-01",
      `${path} ${v.id} (${v.impact}): ${v.help} at ${v.nodes
        .map((n) => n.target.join(" "))
        .slice(0, 3)
        .join(", ")}`,
    );
  }

  const refs = await page.$$eval(
    "a[href], img[src], link[rel~=icon][href], link[rel=stylesheet][href]",
    (els) => els.map((e) => e.getAttribute("href") ?? e.getAttribute("src")),
  );
  for (const ref of new Set(refs)) {
    if (!ref || !ref.startsWith("/") || ref.startsWith("//")) continue; // external links are not checked offline
    const url = ref.split("#")[0];
    if (!checked.has(url)) checked.set(url, resolve(url) ? 200 : 404);
    if (checked.get(url) !== 200) fail("links", `${path} links to missing ${url}`);
  }

  const toggle = await page.$eval("a.lang", (a) => a.getAttribute("href")).catch(() => null);
  const otherLang = path.startsWith("/sw/") ? "/en/" : "/sw/";
  if (!toggle?.startsWith(otherLang)) fail("R-LNG-02", `${path} language toggle points to ${toggle}`);
  else {
    const [target, anchor] = toggle.split("#");
    const file = resolve(target);
    if (!file) fail("R-LNG-02", `${path} language toggle target ${toggle} does not exist`);
    else if (anchor && !readFileSync(file, "utf8").includes(`id="${anchor}"`))
      fail("R-LNG-02", `${path} language toggle anchor #${anchor} is missing on ${target}`);
  }

  const donate = await page.$$eval("a", (as) =>
    as.some((a) => /\/(shiriki|get-involved)\/#donate/.test(a.getAttribute("href") ?? "")),
  );
  if (!donate) fail("R-DON-01", `${path} has no Donate link`);

  await page.close();
}

await browser.close();
server.close();
console.log(`qa: ${pages.length} pages, ${checked.size} internal links checked, axe run on every page`);
if (failures.length) {
  console.error(failures.map((x) => "  ✗ " + x).join("\n"));
  process.exit(1);
}
console.log("qa: all checks passed");
