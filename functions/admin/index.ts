/** Admin home: every kind of content, and what is waiting to be published. */
import { page, html, messages } from "../_lib/html";
import { listRows, status, type Env } from "../_lib/content";
import { TYPES, typeDef } from "../_lib/types";
import type { Admin } from "../_lib/session";

export const onRequestGet: PagesFunction<Env, string, { admin: Admin }> = async ({ request, env, data }) => {
  const rows = await listRows(env);
  const waiting = rows.filter(
    (r) => status(r) === "changed" || (status(r) === "draft" && r.type !== "location"),
  );
  return page(
    "Admin / Usimamizi",
    html`<p>Karibu, ${data.admin.name}.</p>
      ${
        waiting.length
          ? html`<section class="card todo">
              <h2>Not on the website yet / Bado haijachapishwa</h2>
              <ul>
                ${waiting.map((r) => {
                  const def = typeDef(r.type)!;
                  return html`<li>
                    <a href="/admin/c/${r.type}/${r.id}/"
                      >${def.title.split(" / ")[0]}: ${def.label(r.data)}</a
                    >${status(r) === "changed" ? " (changes)" : ""}
                  </li>`;
                })}
              </ul>
            </section>`
          : ""
      }
      <h2>Website content / Maudhui ya tovuti</h2>
      <ul class="tiles">
        ${TYPES.map((t) => {
          const n = rows.filter((r) => r.type === t.type).length;
          return html`<li>
            <a href="/admin/c/${t.type}/"
              >${t.title}<span
                >${t.fixed ? "Kiswahili and English" : `${n} item${n === 1 ? "" : "s"}`}</span
              ></a
            >
          </li>`;
        })}
      </ul>
      <h2>Accounts / Akaunti</h2>
      <ul class="tiles">
        <li>
          <a href="/admin/admins/"
            >Admins / Wasimamizi<span>Add or remove people who can manage the website</span></a
          >
        </li>
        <li>
          <a href="/admin/password/">My password / Nenosiri langu<span>Change your password</span></a>
        </li>
      </ul>`,
    { user: data.admin, ...messages(request) },
  );
};
