/**
 * End-to-end check of content editing in /admin/ (local Cloudflare runtime, pnpm admin:dev,
 * with pnpm admin:seed --local loaded). Usage:
 *   ADMIN_EMAIL=... ADMIN_OTP=... node scripts/admin-content-e2e.mjs [http://localhost:8788]
 * The account must be fresh (one-time password not yet changed). Exit code 1 on any failure.
 */
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { deflateSync, crc32 } from "node:zlib";

const BASE = process.argv[2] ?? "http://localhost:8788";
const EMAIL = process.env.ADMIN_EMAIL;
const OTP = process.env.ADMIN_OTP;
if (!EMAIL || !OTP) throw new Error("Set ADMIN_EMAIL and ADMIN_OTP");

const failures = [];
const check = (ok, msg) => {
  console.log(`${ok ? "  ✓" : "  ✗"} ${msg}`);
  if (!ok) failures.push(msg);
};

/** A real 1800×1200 PNG, made here so the test needs no fixture file. */
function png(w, h) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const rows = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) rows.set([(x * 255) / w, (y * 255) / h, 120], y * (w * 3 + 1) + 1 + x * 3);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const browser = await chromium.launch();
const p = await (await browser.newContext()).newPage();
const cspErrors = [];
p.on("console", (m) => m.type() === "error" && cspErrors.push(m.text()));
const submit = async (selector) => {
  await Promise.all([p.waitForNavigation(), p.click(selector)]);
};
const axe = async (label) => {
  const r = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  check(
    r.violations.length === 0,
    `${label}: no accessibility problems${r.violations.map((v) => ` [${v.id}]`).join("")}`,
  );
};

// Log in and set a password.
await p.goto(`${BASE}/admin/login/`);
await p.fill('input[name="email"]', EMAIL);
await p.fill('input[name="password"]', OTP);
await submit('main button[type="submit"]');
await p.fill('input[name="current"]', OTP);
await p.fill('input[name="next"]', "kahawa chai maji 2026");
await p.fill('input[name="again"]', "kahawa chai maji 2026");
await submit('main button[type="submit"]');

// 1. Home lists the content types and what is not published.
check((await p.locator(".tiles a").count()) >= 11, "admin home lists every kind of content");
check((await p.locator(".todo li").count()) > 0, "admin home lists what is not on the website yet");
await axe("admin home");

// 2. A story without photo, consent and approver cannot be published.
await p.goto(`${BASE}/admin/c/story/`);
await axe("stories list");
await submit('.items a:has-text("Haji returns to university")');
const storyUrl = p.url();
check((await p.locator(".todo li").count()) >= 3, "the checklist lists what is missing");
await axe("story edit page");
await submit('button[value="publish"]');
check(
  /not published/i.test((await p.locator(".err").textContent()) ?? ""),
  "publishing an incomplete story is refused",
);

// 3. Upload a photo: the browser shrinks it to WebP before upload.
// The story form shows one step at a time.
const step = (n) => p.click(`.stepper a[data-step="${n}"]`);
await step(1);
check(
  (await p.locator("section.step:visible").count()) === 1 &&
    (await p.locator('input[name="f_title"]').isVisible()) &&
    !(await p.locator('input[name="f_approvedBy"]').isVisible()),
  "the story form shows one step at a time",
);
await p.click('section.step:visible button[data-go="2"]');
check(await p.locator('textarea[name="f_whatWasDone"]').isVisible(), "Next goes to the following step");
await step(3);
await p.setInputFiles('input[name="f_mainImage__file"]', {
  name: "haji.png",
  mimeType: "image/png",
  buffer: png(1800, 1200),
});
await p.waitForFunction(
  () => document.querySelector('input[name="f_mainImage__file"]').files[0]?.type === "image/webp",
);
await p.fill('input[name="f_mainImage__alt"]', "Haji holding his admission letter outside the university");
await step(4);
await p.check('input[name="f_consentConfirmed"]');
await p.fill('input[name="f_approvedBy"]', "Esco Donald Mkandawile");
await p.fill('input[name="f_approvedOn"]', "2026-12-01");
await submit('button[value="publish"]');
check(/Published/.test((await p.locator(".ok").textContent()) ?? ""), "a complete story is published");
check((await p.locator(".badge.published").count()) === 1, "the story shows as on the website");
const src = await p.locator(".img img").first().getAttribute("src");
const full = await p.request.get(`${BASE}${src.replace("-800.", ".")}`);
const small = await p.request.get(`${BASE}${src}`);
check(full.ok() && full.headers()["content-type"] === "image/webp", "the photo was stored as WebP");
check(
  small.ok() && (await small.body()).length < (await full.body()).length,
  "an 800 px copy was stored too",
);
check(/immutable/.test(full.headers()["cache-control"] ?? ""), "photos are cached by browsers");
const bad = await Promise.all(
  ["/media/img%2F..%2F..%2Fsecret", "/media/secret.txt", "/media/img/2026-12/not-a-photo.html"].map((u) =>
    p.request.get(`${BASE}${u}`).then((r) => r.status()),
  ),
);
check(
  bad.every((s) => s === 404),
  "only photo addresses are served from /media/",
);

// 4. Kiswahili version keeps the facts and links back.
await submit('button[value="translate"]');
check(
  (await p.locator('input[name="f_language"][value="sw"]').isChecked()) &&
    /Copied/.test((await p.locator(".ok").textContent()) ?? ""),
  "Create the Kiswahili version copies the story",
);
check(
  (await p.locator(".more a", { hasText: "English version" }).count()) === 1,
  "the two versions link to each other",
);

// 5. Take the English one off the website.
await p.goto(storyUrl);
await submit('button[value="unpublish"]');
check((await p.locator(".badge.draft").count()) === 1, "a story can be taken off the website");

// 6. Typed HTML is shown as text, never run.
await step(1);
await p.fill('input[name="f_title"]', 'Test <script>alert("x")</script> <b>bold</b>');
await submit('button[value="save"]');
check(
  (await p.locator("main script").count()) === 0 &&
    (await p.locator("h1").textContent()).includes("<script>"),
  "HTML typed into a field is shown as text",
);

// 7. Site notice: new, publish, take off, delete.
await p.goto(`${BASE}/admin/c/siteNotice/new/`);
await p.fill('textarea[name="f_message"]', "An Instagram account called @umbrella_tz_help is not ours.");
await submit('button[value="publish"]');
check((await p.locator(".badge.published").count()) === 1, "a site notice can be published");
await submit('button[value="unpublish"]');
await p.check('.more input[name="confirm"]');
await submit('button[value="delete"]');
check(
  /Deleted/.test((await p.locator(".ok").textContent()) ?? "") &&
    new URL(p.url()).pathname === "/admin/c/siteNotice/",
  "an unpublished notice can be deleted",
);

// 8. A fixed page: Kiswahili home page.
await p.goto(`${BASE}/admin/c/homePage/`);
await submit('.items a:has-text("Kiswahili")');
check(
  (await p.locator('textarea[name="f_mission"]').inputValue()).startsWith("Kuwainua"),
  "the Kiswahili home page opens with its text",
);
await axe("home page edit");

// 9. A post from another website is refused.
const forged = await p.request.post(`${BASE}/admin/c/siteNotice/new/`, {
  headers: { Origin: "https://evil.example" },
  multipart: { action: "publish" },
});
check(forged.status() === 403, "a content post from another website is refused");

check(!cspErrors.some((e) => /Content Security Policy/.test(e)), "no CSP violations");
await browser.close();
console.log(
  failures.length ? `admin-content-e2e: ${failures.length} failed` : "admin-content-e2e: all checks passed",
);
process.exit(failures.length ? 1 : 0);
