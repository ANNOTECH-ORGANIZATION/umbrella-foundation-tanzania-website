/**
 * Admin login. Wrong passwords are counted per account (5 → locked for 15 minutes) and per
 * network address (20 in an hour → refused). The answer never says whether an email exists.
 */
import { page, html, redirect, messages } from "../../_lib/html";
import { DUMMY_HASH, verifyPassword } from "../../_lib/password";
import { audit, clientIp, currentAdmin, startSession, type Env } from "../../_lib/session";

export const MAX_FAILS = 5;
export const LOCK_MS = 15 * 60 * 1000;
export const IP_LIMIT = 20;
const HOUR = 60 * 60 * 1000;

const WRONG = "Wrong email or password / Barua pepe au nenosiri si sahihi.";

function form(request: Request, error?: string, email = "") {
  return page(
    "Log in / Ingia",
    html`<form method="post" class="card narrow">
        <label
          >Email / Barua pepe
          <input type="email" name="email" value="${email}" autocomplete="username" required autofocus />
        </label>
        <label
          >Password / Nenosiri
          <input type="password" name="password" autocomplete="current-password" required />
        </label>
        <button type="submit">Log in / Ingia</button>
      </form>
      <p class="muted narrow">
        Forgot your password? Ask another admin to give you a new one-time password.<br />
        Umesahau nenosiri? Mwombe msimamizi mwingine akupe nenosiri jipya la mara moja.
      </p>`,
    { error: error ?? messages(request).error, notice: messages(request).notice, status: error ? 401 : 200 },
  );
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) =>
  (await currentAdmin(request, env)) ? redirect(request, "/admin/") : form(request);

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const f = await request.formData();
  const email = String(f.get("email") ?? "")
    .trim()
    .slice(0, 200);
  const password = String(f.get("password") ?? "").slice(0, 200);
  const now = Date.now();
  const ip = clientIp(request);

  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_failures WHERE ip = ? AND at > ?")
    .bind(ip, now - HOUR)
    .first<{ n: number }>();
  if ((recent?.n ?? 0) >= IP_LIMIT)
    return form(
      request,
      "Too many attempts. Try again in an hour / Majaribio mengi mno. Jaribu tena baada ya saa moja.",
      email,
    );

  const admin = await env.DB.prepare(
    "SELECT id, email, password_hash, failed_count, locked_until FROM admins WHERE email = ?",
  )
    .bind(email)
    .first<{
      id: number;
      email: string;
      password_hash: string;
      failed_count: number;
      locked_until: number;
    }>();

  if (admin && admin.locked_until > now) {
    await verifyPassword(password, DUMMY_HASH);
    return form(
      request,
      "This account is locked for 15 minutes after too many wrong passwords / Akaunti imefungwa kwa dakika 15.",
      email,
    );
  }
  const ok = await verifyPassword(password, admin?.password_hash ?? DUMMY_HASH);
  if (!admin || !ok) {
    const stmts = [
      env.DB.prepare("INSERT INTO login_failures (ip, at) VALUES (?, ?)").bind(ip, now),
      env.DB.prepare("DELETE FROM login_failures WHERE at < ?").bind(now - 24 * HOUR),
    ];
    if (admin) {
      const fails = admin.failed_count + 1;
      stmts.push(
        env.DB.prepare("UPDATE admins SET failed_count = ?, locked_until = ? WHERE id = ?").bind(
          fails >= MAX_FAILS ? 0 : fails,
          fails >= MAX_FAILS ? now + LOCK_MS : 0,
          admin.id,
        ),
      );
    }
    await env.DB.batch(stmts);
    if (admin && admin.failed_count + 1 >= MAX_FAILS)
      await audit(env, admin.email, "locked", "too many wrong passwords");
    return form(request, WRONG, email);
  }

  await env.DB.prepare("UPDATE admins SET failed_count = 0, locked_until = 0 WHERE id = ?")
    .bind(admin.id)
    .run();
  const cookie = await startSession(env, admin.id);
  await audit(env, admin.email, "login");
  const res = redirect(request, "/admin/");
  res.headers.append("Set-Cookie", cookie);
  return res;
};
