/** List of one content type, e.g. /admin/c/story/. */
import { page, html, messages } from "../../../_lib/html";
import { listRows, status, STATUS_TEXT, type Env } from "../../../_lib/content";
import { typeDef, LANGS } from "../../../_lib/types";
import type { Admin } from "../../../_lib/session";

type Fn = PagesFunction<Env, "type", { admin: Admin }>;

export const onRequestGet: Fn = async ({ request, env, params, data }) => {
  const def = typeDef(String(params.type));
  if (!def)
    return page("Not found", html`<p><a href="/admin/">Back</a></p>`, { user: data.admin, status: 404 });
  const rows = await listRows(env, def.type);
  const base = `/admin/c/${def.type}/`;

  if (def.fixed) {
    const fixedId = (l: string) => (def.type === "legalPage" ? `legalPage-privacy-${l}` : `${def.type}-${l}`);
    return page(
      def.title,
      html`<ul class="items">
        ${LANGS.map((l) => {
          const row = rows.find((r) => r.id === fixedId(l));
          return html`<li>
            <a href="${base}${fixedId(l)}/">${l === "sw" ? "Kiswahili" : "English"}</a>
            <span class="badge ${row ? status(row) : "draft"}"
              >${row ? STATUS_TEXT[status(row)] : "Empty / Tupu"}</span
            >
          </li>`;
        })}
      </ul>`,
      { user: data.admin, ...messages(request) },
    );
  }

  const sorted = [...rows].sort((a, b) => def.sort?.(a.data, b.data) ?? 0);
  return page(
    def.title,
    html`${def.help ? html`<p class="muted">${def.help}</p>` : ""}
      <p><a class="button" href="${base}new/">+ New / Mpya</a></p>
      ${sorted.length ? "" : html`<p>Nothing here yet / Hakuna kitu bado.</p>`}
      <ul class="items">
        ${sorted.map(
          (r) =>
            html`<li>
              <a href="${base}${r.id}/">${def.label(r.data)}</a>
              ${r.data.language ? html`<span class="lang">${String(r.data.language).toUpperCase()}</span>` : ""}
              <span class="badge ${status(r)}">${STATUS_TEXT[status(r)]}</span>
            </li>`,
        )}
      </ul>`,
    { user: data.admin, ...messages(request) },
  );
};
