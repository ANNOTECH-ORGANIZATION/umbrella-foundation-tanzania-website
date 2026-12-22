/**
 * End-to-end check of /admin/ login and accounts in a real browser against the local
 * Cloudflare runtime (pnpm admin:dev). Usage:
 *   ADMIN_EMAIL=... ADMIN_OTP=... node scripts/admin-e2e.mjs [http://localhost:8788]
 * The account must be fresh (one-time password not yet changed). Exit code 1 on any failure.
 */
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const BASE = process.argv[2] ?? "http://localhost:8788";
const EMAIL = process.env.ADMIN_EMAIL;
const OTP = process.env.ADMIN_OTP;
if (!EMAIL || !OTP) throw new Error("Set ADMIN_EMAIL and ADMIN_OTP");

const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "  ✓" : "  ✗"} ${msg}`);
  if (!ok) failures.push(msg);
};

const browser = await chromium.launch();
const ctx = await browser.newContext();
const p = await ctx.newPage();
const violations = [];
p.on(
  "console",
  (m) => m.type() === "error" && /Content Security Policy/.test(m.text()) && violations.push(m.text()),
);
const axe = async (label) => {
  const r = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  check(
    r.violations.length === 0,
    `${label}: no accessibility problems${r.violations.map((v) => ` [${v.id}]`).join("")}`,
  );
};
async function login(page, email, password) {
  await page.goto(`${BASE}/admin/login/`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await Promise.all([page.waitForNavigation(), page.click('main button[type="submit"]')]);
}

// 1. Everything needs a login; the login page is private and locked down.
let r = await p.goto(`${BASE}/admin/admins/`);
check(new URL(p.url()).pathname === "/admin/login/", "a page behind login sends you to the login page");
const h = r.headers();
check(/noindex/.test(h["x-robots-tag"] ?? ""), "admin pages are not indexed");
check(
  /script-src 'self'/.test(h["content-security-policy"] ?? "") &&
    !/unsafe/.test(h["content-security-policy"] ?? ""),
  "admin pages have a strict CSP",
);
check(h["cache-control"] === "no-store", "admin pages are never cached");
await axe("login page");
await p.fill('input[name="password"]', "abc");
await p.click("button.eye");
check(
  (await p.locator('input[name="password"]').getAttribute("type")) === "text" &&
    (await p.locator("button.eye").getAttribute("aria-pressed")) === "true",
  "the eye button shows the password",
);
await p.click("button.eye");
check((await p.locator('input[name="password"]').getAttribute("type")) === "password", "and hides it again");

// 2. Wrong password: same answer for a wrong password and an unknown email.
await login(p, EMAIL, "wrong-password-1");
const wrong1 = await p.locator(".err").textContent();
await login(p, "nobody@example.org", "wrong-password-1");
const wrong2 = await p.locator(".err").textContent();
check(!!wrong1 && wrong1 === wrong2, "wrong password and unknown email get the same message");

// 3. One-time password: must change it before anything else.
await login(p, EMAIL, OTP);
check(
  new URL(p.url()).pathname === "/admin/password/",
  "a one-time password leads straight to Change password",
);
const cookie = (await ctx.cookies()).find((c) => c.name === "__Host-uft_admin");
check(
  !!cookie && cookie.httpOnly && cookie.secure && cookie.sameSite === "Strict",
  "session cookie is HttpOnly, Secure, SameSite=Strict",
);
await p.goto(`${BASE}/admin/admins/`);
check(
  new URL(p.url()).pathname === "/admin/password/",
  "other pages stay closed until the password is changed",
);
await axe("change password page");

const NEW = "mango tembo bahari 42";
await p.fill('input[name="current"]', OTP);
await p.fill('input[name="next"]', "short");
await p.fill('input[name="again"]', "short");
await p.evaluate(() =>
  document.querySelectorAll("input[minlength]").forEach((i) => i.removeAttribute("minlength")),
);
await Promise.all([p.waitForNavigation(), p.click('main button[type="submit"]')]);
check((await p.locator(".err").count()) === 1, "a too-short password is refused");
await p.fill('input[name="current"]', OTP);
await p.fill('input[name="next"]', NEW);
await p.fill('input[name="again"]', NEW);
await Promise.all([p.waitForNavigation(), p.click('main button[type="submit"]')]);
check(
  new URL(p.url()).pathname === "/admin/" && (await p.locator(".ok").count()) === 1,
  "password changed, admin home opens",
);
await axe("admin home");

// 4. Add a colleague: one-time password shown once.
await p.goto(`${BASE}/admin/admins/`);
await p.fill('input[name="name"]', "Second Admin");
await p.fill('input[name="email"]', "second@example.org");
await Promise.all([p.waitForNavigation(), p.click('form.card button[type="submit"]')]);
const otp2 = (await p.locator(".otp").textContent())?.trim() ?? "";
check(/^[A-Za-z0-9]{4}(-[A-Za-z0-9]{4}){3}$/.test(otp2), "adding an admin shows a one-time password");
await axe("admins page");
await p.reload();
check((await p.locator(".otp").count()) === 0, "the one-time password is not shown again on reload");

// 5. A post from another website is refused.
const forged = await p.request.post(`${BASE}/admin/admins/`, {
  headers: { Origin: "https://evil.example" },
  form: { action: "add", name: "X", email: "x@example.org" },
});
check(forged.status() === 403, "a form post from another website is refused");

// 6. Second admin: lockout after 5 wrong passwords, even with the right one after.
const ctx2 = await browser.newContext();
const p2 = await ctx2.newPage();
for (let i = 0; i < 5; i++) await login(p2, "second@example.org", `bad-guess-${i}`);
await login(p2, "second@example.org", otp2);
check(
  /locked/i.test((await p2.locator(".err").textContent()) ?? ""),
  "5 wrong passwords lock the account, even for the right password",
);

// 7. Remove the second admin; their session would end too.
await p.goto(`${BASE}/admin/admins/`);
const row = p.locator("tr", { hasText: "second@example.org" });
await row.locator('input[name="confirm"]').check();
await Promise.all([p.waitForNavigation(), row.locator('button[value="remove"]').click()]);
check(
  (await p.locator("tr", { hasText: "second@example.org" }).count()) === 0,
  "an admin can remove another admin",
);
check(
  (await p.locator(".log").textContent())?.includes("removed admin") ?? false,
  "the activity list records it",
);

// 8. Log out ends the session.
await Promise.all([p.waitForNavigation(), p.click("button.link")]);
await p.goto(`${BASE}/admin/`);
check(new URL(p.url()).pathname === "/admin/login/", "after logging out, admin pages need a login again");

check(violations.length === 0, `no CSP violations${violations.length ? `: ${violations[0]}` : ""}`);
await browser.close();
console.log(failures.length ? `admin-e2e: ${failures.length} failed` : "admin-e2e: all checks passed");
process.exit(failures.length ? 1 : 0);
