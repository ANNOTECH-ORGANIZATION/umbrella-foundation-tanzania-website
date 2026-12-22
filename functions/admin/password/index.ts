/** Change your own password. Required right after logging in with a one-time password. */
import { page, html, redirect, messages } from "../../_lib/html";
import { hashPassword, passwordProblem, verifyPassword } from "../../_lib/password";
import { audit, sha256, COOKIE, type Admin, type Env } from "../../_lib/session";

type Fn = PagesFunction<Env, string, { admin: Admin }>;

function form(request: Request, admin: Admin, error?: string) {
  return page(
    "Change password / Badilisha nenosiri",
    html`${
        admin.must_change
          ? html`<p class="narrow">
              You logged in with a one-time password. Choose your own password to continue.<br />
              Umeingia kwa nenosiri la mara moja. Chagua nenosiri lako mwenyewe ili kuendelea.
            </p>`
          : ""
      }
      <form method="post" class="card narrow">
        <input type="hidden" name="username" value="${admin.email}" autocomplete="username" />
        <label
          >Current password / Nenosiri la sasa
          <input type="password" name="current" autocomplete="current-password" required />
        </label>
        <label
          >New password, at least 10 characters / Nenosiri jipya, herufi 10 au zaidi
          <input type="password" name="next" autocomplete="new-password" minlength="10" required />
        </label>
        <label
          >New password again / Rudia nenosiri jipya
          <input type="password" name="again" autocomplete="new-password" minlength="10" required />
        </label>
        <button type="submit">Save / Hifadhi</button>
      </form>
      <p class="muted narrow">
        Tip: three or four ordinary words make a strong password that is easy to remember.
      </p>`,
    {
      user: admin.must_change ? undefined : admin,
      here: "/admin/password/",
      icon: "password",
      error: error ?? messages(request).error,
      status: error ? 400 : 200,
    },
  );
}

export const onRequestGet: Fn = async ({ request, data }) => form(request, data.admin);

export const onRequestPost: Fn = async ({ request, env, data }) => {
  const { admin } = data;
  const f = await request.formData();
  const current = String(f.get("current") ?? "");
  const next = String(f.get("next") ?? "");
  const again = String(f.get("again") ?? "");
  const row = await env.DB.prepare("SELECT password_hash FROM admins WHERE id = ?")
    .bind(admin.id)
    .first<{ password_hash: string }>();
  if (!row || !(await verifyPassword(current, row.password_hash)))
    return form(request, admin, "The current password is wrong / Nenosiri la sasa si sahihi.");
  if (next !== again)
    return form(request, admin, "The two new passwords are different / Manenosiri mapya hayalingani.");
  if (next === current)
    return form(
      request,
      admin,
      "Choose a password different from the current one / Chagua nenosiri tofauti.",
    );
  const problem = passwordProblem(next, admin.email);
  if (problem) return form(request, admin, problem);

  // Save, and log out every other session of this account (e.g. a phone left logged in).
  const token =
    (request.headers.get("Cookie") ?? "").match(new RegExp(`${COOKIE}=([0-9a-f]{64})`))?.[1] ?? "";
  await env.DB.batch([
    env.DB.prepare("UPDATE admins SET password_hash = ?, must_change = 0 WHERE id = ?").bind(
      await hashPassword(next),
      admin.id,
    ),
    env.DB.prepare("DELETE FROM sessions WHERE admin_id = ? AND token_hash != ?").bind(
      admin.id,
      await sha256(token),
    ),
  ]);
  await audit(env, admin.email, "changed own password");
  return redirect(request, "/admin/", { notice: "Password changed / Nenosiri limebadilishwa." });
};
