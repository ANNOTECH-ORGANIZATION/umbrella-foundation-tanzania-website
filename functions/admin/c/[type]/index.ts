/** List of one content type, e.g. /admin/c/story/, with a filter by status. */
import { page, html, icon, messages, TONE } from "../../../_lib/html";
import { thumb } from "../../../_lib/form";
import { listRows, status, STATUS_TEXT, type Env, type Row, type Status } from "../../../_lib/content";
import { typeDef, LANGS, type Img, type TypeDef } from "../../../_lib/types";
import type { Admin } from "../../../_lib/session";

type Fn = PagesFunction<Env, "type", { admin: Admin }>;

const SHORT: Record<Status, string> = {
  published: "On the website",
  changed: "Changes not published",
  draft: "Not on the website",
};

/** The first photo of an item, for its thumbnail. */
function firstImage(def: TypeDef, row: Row): Img | null {
  for (const f of def.fields)
    if (f.kind === "image") {
      const v = row.data[f.name] as Img | undefined;
      if (v?.key) return v;
    }
  return null;
}

export const onRequestGet: Fn = async ({ request, env, params, data }) => {
  const def = typeDef(String(params.type));
  if (!def)
    return page("Not found", html`<p><a href="/admin/">Back</a></p>`, { user: data.admin, status: 404 });
  const rows = await listRows(env, def.type);
  const base = `/admin/c/${def.type}/`;
  const tone = TONE[def.type] ?? "navy";
  const common = { user: data.admin, here: base, icon: def.type, ...messages(request) };

  if (def.fixed) {
    const fixedId = (l: string) => (def.type === "legalPage" ? `legalPage-privacy-${l}` : `${def.type}-${l}`);
    return page(
      def.title,
      html`<ul class="items lang-cards">
        ${LANGS.map((l) => {
          const row = rows.find((r) => r.id === fixedId(l));
          const st = row ? status(row) : "draft";
          return html`<li class="card">
            <span class="lang-big">${l.toUpperCase()}</span>
            <div class="lang-text">
              <a href="${base}${fixedId(l)}/">${l === "sw" ? "Kiswahili" : "English"}</a>
              <span class="badge ${st}">${row ? STATUS_TEXT[st] : "Empty / Tupu"}</span>
              ${row?.published_at ? html`<small class="muted">Last published ${new Date(row.published_at).toISOString().slice(0, 10)} by ${row.published_by}</small>` : ""}
            </div>
            <a
              class="button secondary small"
              href="${base}${fixedId(l)}/"
              aria-label="Edit / Hariri: ${l === "sw" ? "Kiswahili" : "English"}"
              >${icon("edit")}<span>Edit / Hariri</span></a
            >
          </li>`;
        })}
      </ul>`,
      { ...common, lead: "One page per language. Edit it and press Save and publish." },
    );
  }

  const show = new URL(request.url).searchParams.get("show") ?? "all";
  const count = (s: Status | "waiting") =>
    rows.filter((r) => (s === "waiting" ? status(r) !== "published" : status(r) === s)).length;
  const filters: [string, string, number][] = [
    ["all", "All / Zote", rows.length],
    ["live", "On the website", count("published")],
    ["waiting", "Not published", count("waiting")],
  ];
  const shown = [...rows]
    .filter((r) =>
      show === "live" ? status(r) === "published" : show === "waiting" ? status(r) !== "published" : true,
    )
    .sort((a, b) => def.sort?.(a.data, b.data) ?? 0);
  const hasImages = def.fields.some((f) => f.kind === "image");

  return page(
    def.title,
    html`<nav class="filters" aria-label="Show">
        ${filters.map(
          ([key, label, n]) =>
            html`<a
              href="${base}${key === "all" ? "" : `?show=${key}`}"
              ${key === show ? html`aria-current="page"` : ""}
              >${label} <span class="count">${n}</span></a
            >`,
        )}
      </nav>
      ${
        shown.length
          ? html`<ul class="items card">
              ${shown.map((r) => {
                const st = status(r);
                const img = hasImages ? firstImage(def, r) : null;
                const date = typeof r.data.date === "string" ? r.data.date : "";
                return html`<li>
                  ${
                    hasImages
                      ? img
                        ? html`<img
                            class="thumb"
                            src="${thumb(img.key)}"
                            alt=""
                            width="96"
                            height="64"
                            loading="lazy"
                          />`
                        : html`<span class="thumb empty tone-${tone}">${icon(def.type)}</span>`
                      : html`<span class="row-ic tone-${tone}">${icon(def.type)}</span>`
                  }
                  <div class="item-text">
                    <a href="${base}${r.id}/"
                      >${typeof r.data.title === "string" && r.data.title ? r.data.title : def.label(r.data)}</a
                    >
                    <small class="meta">
                      ${date ? html`<span>${icon("clock")}${date}</span>` : ""}
                      ${r.data.language ? html`<span class="lang">${String(r.data.language).toUpperCase()}</span>` : ""}
                      <span>Updated ${new Date(r.updated_at).toISOString().slice(0, 10)}</span>
                    </small>
                  </div>
                  <span class="badge ${st}">${SHORT[st]}</span>
                  <a
                    class="button secondary small"
                    href="${base}${r.id}/"
                    aria-label="Edit: ${def.label(r.data)}"
                    >${icon("edit")}<span>Edit</span></a
                  >
                </li>`;
              })}
            </ul>`
          : html`<div class="card empty-state">
              <span class="tile-ic tone-${tone}">${icon(def.type)}</span>
              <p>
                ${rows.length ? "Nothing with this status / Hakuna kitu hapa." : "Nothing here yet / Hakuna kitu bado."}
              </p>
              <a class="button" href="${base}new/">${icon("plus")}<span>New / Mpya</span></a>
            </div>`
      }`,
    {
      ...common,
      lead: def.help ?? "",
      tools: html`<a class="button" href="${base}new/">${icon("plus")}<span>New / Mpya</span></a>`,
    },
  );
};
