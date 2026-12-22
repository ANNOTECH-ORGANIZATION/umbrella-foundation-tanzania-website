/**
 * Edit one document: /admin/c/<type>/<id>/ (id "new" for a new one). Save keeps the changes
 * in the admin; Publish puts them on the website (after the checks) and rebuilds the site.
 */
import { page, html, icon, redirect, messages } from "../../../../_lib/html";
import { renderFields, readFields, type Refs } from "../../../../_lib/form";
import {
  deleteRow,
  getRow,
  insertRow,
  listRows,
  newGroup,
  newId,
  otherLang,
  publishRow,
  rebuild,
  saveRow,
  slugTaken,
  status,
  STATUS_TEXT,
  unpublishRow,
  type Env,
  type Row,
} from "../../../../_lib/content";
import { publishProblems, typeDef, type Doc, type Lang, type TypeDef } from "../../../../_lib/types";
import { audit, type Admin } from "../../../../_lib/session";

type Fn = PagesFunction<Env, "type" | "id", { admin: Admin }>;

const PUBLISHED =
  "Published. The website updates in about 2 minutes / Imechapishwa. Tovuti itasasishwa baada ya dakika 2.";
const NO_HOOK =
  "Published here, but the automatic website update is not set up yet (DEPLOY_HOOK_URL, doc 12).";

async function refs(env: Env): Promise<Refs> {
  const all = await listRows(env);
  const groups = new Map<string, string[]>();
  for (const r of all.filter((r) => r.type === "focusArea")) {
    const g = String(r.data.translationGroup ?? r.id);
    groups.set(g, [...(groups.get(g) ?? []), String(r.data.title ?? "")]);
  }
  return {
    focusArea: [...groups].map(([value, titles]) => ({ value, label: titles.filter(Boolean).join(" / ") })),
    location: all
      .filter((r) => r.type === "location")
      .map((r) => ({ value: r.id, label: [r.data.region, r.data.district].filter(Boolean).join(", ") }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  };
}

/** A fixed page that has not been written yet still has its address. */
function fixedLang(def: TypeDef, id: string): Lang | null {
  if (!def.fixed) return null;
  const m = id.match(/-(sw|en)$/);
  const expected = m ? (def.type === "legalPage" ? `legalPage-privacy-${m[1]}` : `${def.type}-${m[1]}`) : "";
  return m && id === expected ? (m[1] as Lang) : null;
}

async function editPage(
  request: Request,
  env: Env,
  admin: Admin,
  def: TypeDef,
  id: string,
  row: Row | null,
  doc: Doc,
  extra?: { error?: string },
) {
  const problems = publishProblems(def, doc);
  const st = row ? status(row) : "draft";
  const other =
    def.translated && row
      ? (await listRows(env, def.type)).find(
          (r) => r.id !== row.id && r.data.translationGroup === doc.translationGroup,
        )
      : undefined;
  return page(
    `${def.title.split(" / ")[0]}: ${row ? def.label(doc) : "new / mpya"}`,
    html`<div class="edit-grid">
        <section
          class="card side-card check-card ${problems.length ? "todo" : "ready"}"
          aria-labelledby="check-h"
        >
          <p class="state">Status: <span class="badge ${st}">${STATUS_TEXT[st]}</span></p>
          ${row?.published_at ? html`<p><small class="muted">Last published ${new Date(row.published_at).toISOString().slice(0, 16).replace("T", " ")} by ${row.published_by}</small></p>` : ""}
          <h2 id="check-h">
            ${problems.length ? "Before you can publish / Kabla ya kuchapisha" : html`${icon("check")} Ready to publish / Tayari kuchapishwa`}
          </h2>
          ${
            problems.length
              ? html`<ul>
                  ${problems.map((p) => html`<li>${p}</li>`)}
                </ul>`
              : html`<p class="muted">Press <strong>Save and publish</strong> to put it on the website.</p>`
          }
        </section>

        <form method="post" enctype="multipart/form-data" class="card edit">
          ${renderFields(def, doc, await refs(env))}
          <div class="actions">
            <button name="action" value="save" class="secondary">Save / Hifadhi</button>
            <button name="action" value="publish">Save and publish / Hifadhi na chapisha</button>
          </div>
        </form>

        ${
          row
            ? html`<section class="card side-card more" aria-labelledby="more-h">
                <h2 id="more-h">More / Zaidi</h2>
                ${
                  def.translated
                    ? other
                      ? html`<p>
                          <a class="button secondary block" href="/admin/c/${def.type}/${other.id}/"
                            >Open the ${other.data.language === "sw" ? "Kiswahili" : "English"} version →</a
                          >
                        </p>`
                      : html`<form method="post">
                          <button name="action" value="translate" class="secondary block">
                            Create the ${otherLang(doc.language) === "sw" ? "Kiswahili" : "English"} version
                          </button>
                        </form>`
                    : ""
                }
                ${row.published ? html`<form method="post"><button name="action" value="unpublish" class="secondary block">Take off the website / Ondoa kwenye tovuti</button></form>` : ""}
                ${
                  !row.published && !def.fixed
                    ? html`<form method="post" class="danger-zone">
                        <p class="muted">Delete for good. This cannot be undone.</p>
                        <label class="confirm"
                          ><input type="checkbox" name="confirm" value="yes" required /> Yes, delete / Ndiyo,
                          futa</label
                        >
                        <button name="action" value="delete" class="danger">Delete / Futa</button>
                      </form>`
                    : ""
                }
              </section>`
            : ""
        }
      </div>
      <script src="/admin-assets/admin.js" defer></script>`,
    {
      user: admin,
      here: `/admin/c/${def.type}/`,
      icon: def.type,
      crumb: html`<a href="/admin/c/${def.type}/">${icon("back")}<span>${def.title}</span></a>`,
      ...messages(request),
      ...extra,
    },
  );
}

async function load(env: Env, typeParam: string, id: string) {
  const def = typeDef(typeParam);
  if (!def || (def.fixed && id === "new")) return null;
  const row = id === "new" ? null : await getRow(env, id);
  if (row && row.type !== def.type) return null;
  const lang = fixedLang(def, id);
  if (!row && id !== "new" && !lang) return null;
  return { def, row, lang };
}

const notFound = (admin: Admin) =>
  page("Not found", html`<p><a href="/admin/">Back</a></p>`, { user: admin, status: 404 });

export const onRequestGet: Fn = async ({ request, env, params, data }) => {
  const id = String(params.id);
  const found = await load(env, String(params.type), id);
  if (!found) return notFound(data.admin);
  const { def, row, lang } = found;
  const q = new URL(request.url).searchParams.get("lang");
  const doc: Doc = row?.data ?? {
    ...(lang || def.fields.some((f) => f.name === "language")
      ? { language: lang ?? (q === "en" ? "en" : "sw") }
      : {}),
    ...(def.type === "siteNotice"
      ? { active: true, level: "warning", from: new Date().toISOString().slice(0, 10) }
      : {}),
    ...(def.type === "story" ? { beneficiaryNaming: "firstName" } : {}),
    ...(def.type === "timelineEvent" ? { datePrecision: "day" } : {}),
  };
  return editPage(request, env, data.admin, def, id, row, doc);
};

export const onRequestPost: Fn = async ({ request, env, params, data, waitUntil }) => {
  const id = String(params.id);
  const found = await load(env, String(params.type), id);
  if (!found) return notFound(data.admin);
  const { def, lang } = found;
  let row = found.row;
  const me = data.admin.email;
  const fd = await request.formData();
  const action = String(fd.get("action") ?? "save");
  const here = (rowId: string) => `/admin/c/${def.type}/${rowId}/`;

  if (row && action === "unpublish") {
    await unpublishRow(env, row.id);
    await audit(env, me, "took off the website", `${def.type}: ${def.label(row.data)}`);
    waitUntil(rebuild(env));
    return redirect(request, here(row.id), {
      notice: "Taken off the website. It disappears in about 2 minutes.",
    });
  }
  if (row && action === "delete") {
    if (row.published || def.fixed || fd.get("confirm") !== "yes")
      return redirect(request, here(row.id), {
        error: "Take it off the website first, then tick Yes to delete.",
      });
    await deleteRow(env, row.id);
    await audit(env, me, "deleted", `${def.type}: ${def.label(row.data)}`);
    return redirect(request, `/admin/c/${def.type}/`, { notice: "Deleted / Imefutwa." });
  }
  if (row && action === "translate" && def.translated) {
    const lang2 = otherLang(row.data.language);
    const existing = (await listRows(env, def.type)).find(
      (r) => r.data.translationGroup === row!.data.translationGroup && r.data.language === lang2,
    );
    if (existing) return redirect(request, here(existing.id));
    const copyId = newId(def.type, lang2, String(row.data.translationGroup));
    await insertRow(env, copyId, def.type, { ...row.data, language: lang2 }, me);
    await audit(env, me, "created a translation", `${def.type}: ${def.label(row.data)} → ${lang2}`);
    return redirect(request, here(copyId), {
      notice: "Copied. Now translate the texts, then publish / Imenakiliwa. Sasa tafsiri maandishi.",
    });
  }

  // Save (and maybe publish)
  const { doc, errors } = await readFields(env, def, fd, row?.data ?? (lang ? { language: lang } : {}));
  if (lang) doc.language = lang;
  if (!row) {
    if (def.translated) doc.translationGroup = newGroup();
    const newRowId = id === "new" ? newId(def.type, doc.language, doc.translationGroup) : id;
    await insertRow(env, newRowId, def.type, doc, me);
    await audit(env, me, "created", `${def.type}: ${def.label(doc)}`);
    row = (await getRow(env, newRowId))!;
  } else {
    await saveRow(env, row.id, doc, me);
    row = { ...row, data: doc };
  }
  if (errors.length)
    return editPage(request, env, data.admin, def, row.id, row, doc, { error: errors.join(" ") });

  if (action === "publish") {
    const problems = publishProblems(def, doc);
    if (await slugTaken(env, row))
      problems.push(
        "Another published item already uses this web address: change the title or the web address.",
      );
    if (problems.length)
      return redirect(request, here(row.id), {
        error: "Saved, but not published: see the list above / Imehifadhiwa, haijachapishwa.",
      });
    await publishRow(env, row.id, me);
    await audit(env, me, "published", `${def.type}: ${def.label(doc)}`);
    const hook = !!env.DEPLOY_HOOK_URL;
    waitUntil(rebuild(env));
    return redirect(request, here(row.id), { notice: hook ? PUBLISHED : NO_HOOK });
  }
  return redirect(request, here(row.id), {
    notice: "Saved. Not on the website until you publish / Imehifadhiwa.",
  });
};
