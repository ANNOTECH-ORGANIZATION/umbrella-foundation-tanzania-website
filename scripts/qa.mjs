#!/usr/bin/env node
/**
 * Browser QA on the built site (docs/10-testing-and-acceptance.md). Serves dist/,
 * opens every page in Chromium on a phone-sized screen and checks:
 *  R-A11Y-01  no critical, serious or moderate axe violations (WCAG 2.2 A/AA and
 *             axe best-practice rules, doc 07)
 *  links      every internal link and image on the page resolves (no 404s)
 *  R-LNG-02   the language toggle opens the matching page in the other language
 *  R-DON-01   a Donate link is on every page
 *  R-A11Y-02  keyboard: Tab reaches the skip link first and it works; every focused element
 *             shows a focus ring and is not hidden under the sticky header or the phone's
 *             bottom bar (WCAG 2.2 2.4.7, 2.4.11), forwards and backwards, phone and desktop
 *  R-FRM-06   a failed form send keeps the text, explains the field in the page language,
 *             focuses it; a successful send clears the browser's copy
 *  R-OPS-03   no Content Security Policy violations on any page, and the policy really
 *             blocks a script injected into the page
 *  R-A11Y-04  high-contrast mode (forced colours): buttons, chips, notices and the payment
 *             boxes keep a visible border, since background colours are dropped
 *  R-A11Y-03  tap targets: every link, button and field on the phone layout is at least
 *             44×44 px (doc 07), except links inside running text
 * Run after `pnpm build`. Exit code 1 on any failure.
 */
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { posix } from "node:path";
const { join, extname, relative } = posix;
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

// Forward slashes on every OS, so page paths match URLs (Windows paths use backslashes).
const DIST = fileURLToPath(new URL("../dist/", import.meta.url)).replaceAll("\\", "/");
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
// Record every Content Security Policy violation the browser reports (R-OPS-03).
await context.addInitScript(() => {
  window.__csp = [];
  document.addEventListener("securitypolicyviolation", (e) =>
    window.__csp.push(`${e.violatedDirective} blocked ${e.blockedURI || "inline"}`),
  );
});

/**
 * Walk the page with the keyboard (`key` is Tab or Shift+Tab) and report every focused
 * element without a visible focus ring, off screen, or covered by something else at its centre.
 */
async function keyboardProblems(page, key) {
  if (key === "Shift+Tab")
    await page.evaluate(() =>
      [...document.querySelectorAll("a[href],button,input,select,textarea")]
        .filter((e) => e.tabIndex >= 0 && !e.closest("[hidden],.hp"))
        .at(-1)
        ?.focus(),
    );
  const problems = [];
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    await page.keyboard.press(key);
    const f = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
      const onScreen = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
      const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
      const y = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
      const top = document.elementFromPoint(x, y);
      const cover = onScreen && top && !el.contains(top) && !top.contains(el) ? top : null;
      const name = (e) => e.id || `${e.tagName.toLowerCase()}.${[...e.classList].join(".")}`;
      return {
        what: `${name(el)} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}"`,
        ring,
        onScreen,
        cover: cover ? name(cover) : null,
      };
    });
    if (!f || seen.has(f.what)) break; // back at the start
    seen.add(f.what);
    if (!f.ring) problems.push(`${f.what} has no visible focus ring`);
    else if (!f.onScreen) problems.push(`${f.what} is off screen when focused`);
    else if (f.cover) problems.push(`${f.what} is hidden under ${f.cover} when focused`);
  }
  return problems;
}

const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await desktop.route(/challenges\.cloudflare\.com/, (r) => r.abort());

for (const path of pages) {
  const page = await context.newPage();
  const res = await page.goto(BASE + path, { waitUntil: "load" });
  if (!res || res.status() !== 200) {
    fail("links", `${path} returned ${res?.status()}`);
    await page.close();
    continue;
  }

  const csp = await page.evaluate(() => window.__csp);
  for (const v of csp) fail("R-OPS-03", `${path} CSP violation: ${v}`);
  if (path === pages[0]) {
    // The policy must hold: a script injected into the page does not run.
    const ran = await page.evaluate(async () => {
      const s = document.createElement("script");
      s.textContent = "window.__injected = true";
      document.body.append(s);
      await new Promise((r) => setTimeout(r, 50));
      return window.__injected === true;
    });
    if (ran) fail("R-OPS-03", `${path} runs a script injected into the page: the CSP does not protect it`);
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

  // R-A11Y-03: tap targets of at least 44×44 px. A link inside a sentence is exempt; a
  // "stretched" link (absolute ::after, e.g. a story card title) counts the area it covers.
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,summary")]
      .filter((e) => !e.closest(".hp,[hidden],.skip") && e.getClientRects().length)
      .flatMap((e) => {
        const cs = getComputedStyle(e);
        const parent = e.parentElement;
        const inText =
          e.tagName === "A" &&
          cs.display === "inline" &&
          parent &&
          !/^H[1-6]$/.test(parent.tagName) &&
          parent.textContent.trim().length > e.textContent.trim().length + 3;
        if (inText) return [];
        const stretched = getComputedStyle(e, "::after").position === "absolute" && e.offsetParent;
        const r = (stretched ? e.offsetParent : e).getBoundingClientRect();
        if (r.width >= 44 && r.height >= 44) return [];
        const label = (e.textContent || e.getAttribute("aria-label") || e.id).trim().slice(0, 30);
        return [`${e.tagName.toLowerCase()} "${label}" ${Math.round(r.width)}×${Math.round(r.height)}`];
      }),
  );
  for (const s of small) fail("R-A11Y-03", `${path} tap target too small: ${s}`);

  // R-A11Y-02: skip link first, then a full keyboard walk on the phone and the desktop layout.
  await page.goto(BASE + path, { waitUntil: "load" });
  await page.keyboard.press("Tab");
  const first = await page.evaluate(() => document.activeElement?.className);
  if (first !== "skip") fail("R-A11Y-02", `${path} first Tab goes to "${first}", not the skip link`);
  else {
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    // Focus continues from <main>: the first focusable element at or after it (the footer when
    // the page body has no links).
    const ok = await page.evaluate(() => {
      const main = document.getElementById("main");
      const all = [...document.querySelectorAll("a[href],button,input,select,textarea")].filter(
        (e) => e.tabIndex >= 0 && !e.closest("[hidden],.hp") && e.getClientRects().length,
      );
      const next = all.find((e) => main && (main.contains(e) || main.compareDocumentPosition(e) & 4));
      return document.activeElement === next;
    });
    if (!ok) fail("R-A11Y-02", `${path} skip link does not move the keyboard to the main content`);
  }
  for (const [layout, p] of [
    ["phone", page],
    ["desktop", await desktop.newPage()],
  ]) {
    for (const key of ["Tab", "Shift+Tab"]) {
      await p.goto(BASE + path, { waitUntil: "load" });
      for (const problem of await keyboardProblems(p, key))
        fail("R-A11Y-02", `${path} (${layout}, ${key}) ${problem}`);
    }
    if (p !== page) await p.close();
  }

  await page.close();
}
await desktop.close();

// R-FRM-06 and form recovery: a failed send keeps what was typed, explains the field in the
// page language and focuses it; a successful send clears the saved copy. /api/inquiry is a
// Pages Function (not served here), so its redirect is simulated.
for (const [lang, path] of [
  ["sw", "/sw/mawasiliano/"],
  ["en", "/en/contact/"],
]) {
  const page = await context.newPage();
  let reply = "error";
  await page.route("**/api/inquiry", (r) =>
    r.fulfill({
      status: 303,
      headers: { Location: `${path}?form=${reply}${reply === "error" ? "&fields=contact" : ""}#form` },
    }),
  );
  await page.goto(BASE + path);
  const typed = { name: "Amina", contact: "0712 345 678", message: "I would like to volunteer in Dodoma." };
  await page.fill("#f-name", typed.name);
  await page.fill("#f-contact", typed.contact);
  await page.selectOption("#f-type", "volunteer");
  await page.fill("#f-message", typed.message);
  await Promise.all([page.waitForURL(/form=error/), page.click('button[type="submit"]')]);
  const after = {
    name: await page.inputValue("#f-name"),
    contact: await page.inputValue("#f-contact"),
    type: await page.inputValue("#f-type"),
    message: await page.inputValue("#f-message"),
  };
  const want = { ...typed, type: "volunteer" };
  if (Object.keys(want).some((k) => after[k] !== want[k]))
    fail("R-FRM-06", `${path} lost what was typed after an error: ${JSON.stringify(after)}`);
  if (!(await page.isVisible("#err-contact"))) fail("R-FRM-06", `${path} does not explain the contact field`);
  if (await page.isVisible("#err-name")) fail("R-FRM-06", `${path} shows an error for a field that was fine`);
  if ((await page.getAttribute("#f-contact", "aria-describedby")) !== "err-contact")
    fail("R-FRM-06", `${path} error is not linked to its field`);
  const focused = await page
    .waitForFunction(() => document.activeElement?.id === "f-contact", null, { timeout: 3000 })
    .then(
      () => true,
      () => false,
    );
  if (!focused) fail("R-FRM-06", `${path} does not move focus to the field to fix`);
  const errText = await page.textContent("#err-contact");
  const looksEnglish = /Please/.test(errText ?? "");
  if ((lang === "sw") === looksEnglish)
    fail("R-FRM-06", `${path} error is not in the page language: ${errText}`);

  reply = "sent";
  await Promise.all([page.waitForURL(/form=sent/), page.click('button[type="submit"]')]);
  if (await page.evaluate(() => sessionStorage.getItem("inquiry-draft")))
    fail("R-FRM-04", `${path} keeps the typed text in the browser after sending`);
  await page.close();
}

// R-FRM-05: without JavaScript the spam check cannot run, so the contact pages must say how
// else to reach the foundation, with working WhatsApp and phone links.
const noJs = await browser.newContext({ javaScriptEnabled: false });
for (const path of ["/sw/mawasiliano/", "/en/contact/"]) {
  const page = await noJs.newPage();
  await page.goto(BASE + path);
  const note = page.locator("#form .notice--err");
  if (!(await note.isVisible()))
    fail("R-FRM-05", `${path} gives no other way to reach us without JavaScript`);
  else {
    const hrefs = await note.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    if (!hrefs.some((h) => h?.startsWith("https://wa.me/")) || !hrefs.some((h) => h?.startsWith("tel:+255")))
      fail("R-FRM-05", `${path} no-JavaScript note lacks WhatsApp or phone links: ${hrefs.join(", ")}`);
  }
  await page.close();
}
await noJs.close();

// R-A11Y-04: in high-contrast mode only borders survive; check the shapes that carry meaning.
const contrast = await browser.newContext({
  viewport: { width: 412, height: 915 },
  isMobile: true,
  forcedColors: "active",
  colorScheme: "dark",
});
await contrast.route(/challenges\.cloudflare\.com/, (r) => r.abort());
for (const path of ["/sw/", "/en/stories/", "/sw/shiriki/", "/en/contact/?form=error&fields=contact"]) {
  const page = await contrast.newPage();
  await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForTimeout(100);
  const bare = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        ".btn, a.tag, .notice, .site-notice, .donate .payee, .donate .number-box, .field-error",
      ),
    ]
      .filter((e) => e.getClientRects().length && !e.hidden)
      .filter((e) => {
        const cs = getComputedStyle(e);
        return ["Top", "Right", "Bottom", "Left"].every(
          (s) => parseFloat(cs[`border${s}Width`]) === 0 || cs[`border${s}Style`] === "none",
        );
      })
      .map(
        (e) =>
          `${e.tagName.toLowerCase()}.${[...e.classList].join(".")} "${e.textContent.trim().slice(0, 25)}"`,
      ),
  );
  for (const b of bare)
    fail("R-A11Y-04", `${path} in high-contrast mode, ${b} has no border and loses its shape`);
  await page.close();
}
await contrast.close();

await browser.close();
server.close();
console.log(`qa: ${pages.length} pages, ${checked.size} internal links checked, axe run on every page`);
if (failures.length) {
  console.error(failures.map((x) => "  ✗ " + x).join("\n"));
  process.exit(1);
}
console.log("qa: all checks passed");
