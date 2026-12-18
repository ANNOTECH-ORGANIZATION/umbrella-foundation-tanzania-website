/** Admin home. */
import { page, html, messages } from "../_lib/html";
import type { Admin, Env } from "../_lib/session";

export const onRequestGet: PagesFunction<Env, string, { admin: Admin }> = async ({ request, data }) =>
  page(
    "Admin / Usimamizi",
    html`<p>Karibu, ${data.admin.name}.</p>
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
