/**
 * Admins page: everyone who can manage the website. Any admin can add a colleague, give
 * someone a new one-time password, or remove someone else. A one-time password is shown
 * once, on screen only, and must be changed at the first login.
 */
import { page, html, redirect, messages, type Raw } from "../../_lib/html";
import { hashPassword, oneTimePassword } from "../../_lib/password";
import { audit, type Admin, type Env } from "../../_lib/session";

type Fn = PagesFunction<Env, string, { admin: Admin }>;

interface Row {
  id: number;
  email: string;
  name: string;
  must_change: number;
  locked_until: number;
  created_at: number;
  created_by: string;
}

const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i;
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

async function listPage(request: Request, env: Env, me: Admin, extra?: Raw, error?: string) {
  const { results: admins } = await env.DB.prepare(
    "SELECT id, email, name, must_change, locked_until, created_at, created_by FROM admins ORDER BY name",
  ).all<Row>();
  const { results: log } = await env.DB.prepare(
    "SELECT at, actor, action, detail FROM audit ORDER BY id DESC LIMIT 30",
  ).all<{
    at: number;
    actor: string;
    action: string;
    detail: string;
  }>();
  const now = Date.now();
  return page(
    "Admins / Wasimamizi",
    html`${extra ?? ""}
      <table>
        <thead>
          <tr>
            <th>Name / Jina</th>
            <th>Email</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${admins.map(
            (a) =>
              html`<tr>
                <td>${a.name}${a.id === me.id ? " (you / wewe)" : ""}</td>
                <td>${a.email}</td>
                <td>
                  ${a.locked_until > now ? "Locked / Imefungwa" : a.must_change ? "Waiting for first login / Hajaingia bado" : "Active / Hai"}<br />
                  <small class="muted">Added ${day(a.created_at)} by ${a.created_by}</small>
                </td>
                <td>
                  ${
                    a.id === me.id
                      ? html`<a href="/admin/password/">Change password</a>`
                      : html`<form method="post" class="inline">
                            <input type="hidden" name="id" value="${a.id}" />
                            <button name="action" value="reset" class="secondary">
                              New one-time password
                            </button>
                          </form>
                          <form method="post" class="inline">
                            <input type="hidden" name="id" value="${a.id}" />
                            <label class="confirm"
                              ><input type="checkbox" name="confirm" value="yes" required /> Yes /
                              Ndiyo</label
                            >
                            <button name="action" value="remove" class="danger">Remove / Ondoa</button>
                          </form>`
                  }
                </td>
              </tr>`,
          )}
        </tbody>
      </table>

      <h2>Add an admin / Ongeza msimamizi</h2>
      <form method="post" class="card narrow">
        <input type="hidden" name="action" value="add" />
        <label>Name / Jina <input name="name" required maxlength="80" /></label>
        <label>Email / Barua pepe <input type="email" name="email" required maxlength="200" /></label>
        <button type="submit">Add and create a one-time password</button>
      </form>

      <h2>Recent activity / Shughuli za karibuni</h2>
      <ul class="log">
        ${log.map(
          (l) =>
            html`<li>
              <time>${new Date(l.at).toISOString().slice(0, 16).replace("T", " ")}</time> ${l.actor}:
              ${l.action}${l.detail ? html` (${l.detail})` : ""}
            </li>`,
        )}
      </ul>`,
    { user: me, ...messages(request), ...(error ? { error } : {}) },
  );
}

/** Shown once, never stored or sent anywhere. */
const showPassword = (who: string, email: string, password: string) =>
  html`<div class="card secret" role="status">
    <p><strong>One-time password for ${who}</strong> (${email}):</p>
    <p class="otp">${password}</p>
    <p>
      Give it to them in person or by phone, not by email. It is shown only now. At the first login they must
      choose their own password.<br />
      Mpe ana kwa ana au kwa simu, si kwa barua pepe. Linaonekana sasa tu.
    </p>
  </div>`;

export const onRequestGet: Fn = ({ request, env, data }) => listPage(request, env, data.admin);

export const onRequestPost: Fn = async ({ request, env, data }) => {
  const me = data.admin;
  const f = await request.formData();
  const action = String(f.get("action") ?? "");

  if (action === "add") {
    const name = String(f.get("name") ?? "")
      .trim()
      .slice(0, 80);
    const email = String(f.get("email") ?? "")
      .trim()
      .toLowerCase()
      .slice(0, 200);
    if (!name || !EMAIL.test(email))
      return listPage(
        request,
        env,
        me,
        undefined,
        "Enter a name and a valid email / Weka jina na barua pepe sahihi.",
      );
    const exists = await env.DB.prepare("SELECT 1 FROM admins WHERE email = ?").bind(email).first();
    if (exists)
      return listPage(
        request,
        env,
        me,
        undefined,
        "That email is already an admin / Barua pepe hiyo tayari ni msimamizi.",
      );
    const otp = oneTimePassword();
    await env.DB.prepare(
      "INSERT INTO admins (email, name, password_hash, must_change, created_at, created_by) VALUES (?, ?, ?, 1, ?, ?)",
    )
      .bind(email, name, await hashPassword(otp), Date.now(), me.email)
      .run();
    await audit(env, me.email, "added admin", email);
    return listPage(request, env, me, showPassword(name, email, otp));
  }

  const id = Number(f.get("id"));
  const target = await env.DB.prepare("SELECT id, email, name FROM admins WHERE id = ?")
    .bind(id)
    .first<{ id: number; email: string; name: string }>();
  if (!target || target.id === me.id)
    return redirect(request, "/admin/admins/", {
      error: "Choose another admin / Chagua msimamizi mwingine.",
    });

  if (action === "reset") {
    const otp = oneTimePassword();
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE admins SET password_hash = ?, must_change = 1, failed_count = 0, locked_until = 0 WHERE id = ?",
      ).bind(await hashPassword(otp), target.id),
      env.DB.prepare("DELETE FROM sessions WHERE admin_id = ?").bind(target.id),
    ]);
    await audit(env, me.email, "gave a new one-time password to", target.email);
    return listPage(request, env, me, showPassword(target.name, target.email, otp));
  }

  if (action === "remove") {
    if (f.get("confirm") !== "yes")
      return redirect(request, "/admin/admins/", { error: "Tick Yes to confirm / Weka alama kwenye Ndiyo." });
    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE admin_id = ?").bind(target.id),
      env.DB.prepare("DELETE FROM admins WHERE id = ?").bind(target.id),
    ]);
    await audit(env, me.email, "removed admin", target.email);
    return redirect(request, "/admin/admins/", { notice: `${target.name} was removed / ameondolewa.` });
  }

  return redirect(request, "/admin/admins/");
};
