/**
 * End-to-end: what an admin publishes reaches the website build, and nothing else does.
 * Needs the local admin running (pnpm admin:dev) with CONTENT_TOKEN set for it, and a fresh
 * admin account. Usage:
 *   ADMIN_EMAIL=... ADMIN_OTP=... CONTENT_TOKEN=... node scripts/admin-site-e2e.mjs [http://localhost:8788]
 * It rebuilds dist/ from the admin's content and runs pnpm verify on it.
 */
import { chromium } from "playwright";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:8788";
const { ADMIN_EMAIL: EMAIL, ADMIN_OTP: OTP, CONTENT_TOKEN: TOKEN } = process.env;
if (!EMAIL || !OTP || !TOKEN) throw new Error("Set ADMIN_EMAIL, ADMIN_OTP and CONTENT_TOKEN");

const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "  ✓" : "  ✗"} ${msg}`);
  if (!ok) failures.push(msg);
};
const stamp = Date.now().toString(36);

// 1. The content endpoint answers only the build.
const api = `${BASE}/api/content`;
check((await fetch(api)).status === 401, "the content endpoint refuses a request without the token");
check(
  (await fetch(api, { headers: { Authorization: "Bearer wrong-token-wrong-token-wrong-token" } })).status ===
    401,
  "and a wrong token",
);

// 2. An admin publishes a new mission (English) and saves, without publishing, a Kiswahili one.
const browser = await chromium.launch();
const p = await (await browser.newContext()).newPage();
const go = (sel) => Promise.all([p.waitForNavigation(), p.click(sel)]);
await p.goto(`${BASE}/admin/login/`);
await p.fill('input[name="email"]', EMAIL);
await p.fill('input[name="password"]', OTP);
await go('main button[type="submit"]');
await p.fill('input[name="current"]', OTP);
await p.fill('input[name="next"]', "jua mvua upepo 2026");
await p.fill('input[name="again"]', "jua mvua upepo 2026");
await go('main button[type="submit"]');

const PUBLISHED = `Published mission ${stamp}: to uplift vulnerable Tanzanians.`;
const SAVED_ONLY = `Draft mission ${stamp} that must not be on the website.`;
await p.goto(`${BASE}/admin/c/homePage/homePage-en/`);
await p.fill('textarea[name="f_mission"]', PUBLISHED);
await go('button[value="publish"]');
check((await p.locator(".badge.published").count()) === 1, "the English home page is published");
await p.goto(`${BASE}/admin/c/homePage/homePage-sw/`);
await p.fill('textarea[name="f_mission"]', SAVED_ONLY);
await go('button[value="save"]');

const NOTICE = `Akaunti ya @fake_${stamp} si yetu.`;
await p.goto(`${BASE}/admin/c/siteNotice/new/?lang=sw`);
await p.fill('textarea[name="f_message"]', NOTICE);
await go('button[value="publish"]');
await browser.close();

const res = await fetch(api, { headers: { Authorization: `Bearer ${TOKEN}` } });
const body = await res.json();
check(
  res.ok && body.items.some((i) => i.data.mission === PUBLISHED),
  "the endpoint returns what was published",
);
check(!JSON.stringify(body).includes(SAVED_ONLY), "the endpoint never returns work that was only saved");

// 3. Build the website from the admin and check the pages.
execSync("pnpm -s build", {
  stdio: "ignore",
  env: { ...process.env, CONTENT_TOKEN: TOKEN, CONTENT_API_URL: api },
});
const en = readFileSync("dist/en/index.html", "utf8");
const sw = readFileSync("dist/sw/index.html", "utf8");
check(en.includes(PUBLISHED.replace(/'/g, "&#39;")), "the English home page shows the published mission");
check(
  !sw.includes(SAVED_ONLY) && !en.includes(SAVED_ONLY),
  "the saved-only Kiswahili mission is not on the website",
);
check(
  sw.includes(NOTICE) && !en.includes(NOTICE),
  "the published Kiswahili notice shows on Kiswahili pages only",
);
check(!/cdn\.sanity\.io/.test(en + sw), "no page refers to Sanity any more");
let verified = true;
try {
  execSync("pnpm -s verify", { stdio: "ignore" });
} catch {
  verified = false;
}
check(verified, "the site built from the admin passes pnpm verify");

console.log(
  failures.length ? `admin-site-e2e: ${failures.length} failed` : "admin-site-e2e: all checks passed",
);
process.exit(failures.length ? 1 : 0);
