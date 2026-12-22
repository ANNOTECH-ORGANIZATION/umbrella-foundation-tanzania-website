/** Admin home: a few real numbers, what is waiting to be published, and every kind of content. */
import { page, html, icon, messages, TONE } from "../_lib/html";
import { listRows, status, STATUS_TEXT, type Env } from "../_lib/content";
import { TYPES, typeDef, todayTZ } from "../_lib/types";
import type { Admin } from "../_lib/session";

/** How many waiting items the home page lists before summing up by kind. */
const SHOW = 6;

export const onRequestGet: PagesFunction<Env, string, { admin: Admin }> = async ({ request, env, data }) => {
  const rows = await listRows(env);
  const admins = await env.DB.prepare("SELECT COUNT(*) AS n FROM admins").first<{ n: number }>();
  const waiting = rows.filter(
    (r) => status(r) === "changed" || (status(r) === "draft" && r.type !== "location"),
  );
  const stories = rows.filter((r) => r.type === "story");
  const live = stories.filter((r) => r.published).length;
  const today = todayTZ();
  const notices = rows.filter((r) => {
    const n = r.published;
    if (r.type !== "siteNotice" || !n?.active) return false;
    return String(n.from ?? "") <= today && (!n.until || String(n.until) >= today);
  }).length;
  const first = data.admin.name.split(/\s+/)[0];

  const stat = (
    ic: string,
    tone: string,
    label: string,
    value: string | number,
    note: string,
    href: string,
  ) =>
    html`<a class="stat" href="${href}">
      <span class="tile-ic tone-${tone}">${icon(ic)}</span>
      <span class="stat-text">
        <span class="stat-label">${label}</span>
        <strong class="stat-value">${value}</strong>
        <small>${note}</small>
      </span>
    </a>`;

  return page(
    `Karibu, ${first}`,
    html`<section class="hero" aria-label="Quick actions">
        <div>
          <p class="hero-k">The Umbrella Foundation Tanzania</p>
          <p class="hero-t">
            Publish stories, update the pages and keep visitors safe, from your phone or computer.<br />
            <span lang="sw">Chapisha hadithi na usasishe kurasa, kwa simu au kompyuta.</span>
          </p>
          <p class="hero-actions">
            <a class="button accent" href="/admin/c/story/new/"
              >${icon("plus")}<span>New story / Hadithi mpya</span></a
            >
            <a class="button ghost" href="/">${icon("external")}<span>Open the website</span></a>
          </p>
        </div>
        <img src="/brand/mark.svg" alt="" width="120" height="120" />
      </section>

      <div class="stats">
        ${stat("story", "navy", "Stories on the website", `${live} / ${stories.length}`, "published / all stories", "/admin/c/story/")}
        ${stat("clock", "orange", "Waiting to publish", waiting.length, waiting.length ? "see the list below" : "everything is published", "#waiting")}
        ${stat("siteNotice", "yellow", "Site notice", notices ? "Shown" : "None", notices ? "a notice is on the website now" : "no warning on the website", "/admin/c/siteNotice/")}
        ${stat("admins", "green", "Admins", admins?.n ?? 0, "people who can log in", "/admin/admins/")}
      </div>

      <div class="home-grid">
        <section class="card panel" aria-labelledby="content-h">
          <div class="panel-head">
            <h2 id="content-h">Website content / Maudhui ya tovuti</h2>
          </div>
          <ul class="tiles">
            ${TYPES.map((t) => {
              const n = rows.filter((r) => r.type === t.type).length;
              return html`<li>
                <a href="/admin/c/${t.type}/">
                  <span class="tile-ic tone-${TONE[t.type] ?? "navy"}">${icon(t.type)}</span>
                  <span class="tile-text"
                    ><strong>${t.title}</strong
                    ><small
                      >${t.fixed ? "Kiswahili and English" : `${n} item${n === 1 ? "" : "s"}`}</small
                    ></span
                  >
                  ${icon("chevron")}
                </a>
              </li>`;
            })}
          </ul>
        </section>

        <section
          class="card panel ${waiting.length ? "todo" : "ready"}"
          id="waiting"
          aria-labelledby="waiting-h"
        >
          <div class="panel-head">
            <h2 id="waiting-h">Not on the website yet / Bado haijachapishwa</h2>
            <span class="count">${waiting.length}</span>
          </div>
          ${
            waiting.length
              ? html`<ul class="rows">
                    ${waiting.slice(0, SHOW).map((r) => {
                      const def = typeDef(r.type)!;
                      return html`<li>
                        <span class="row-ic tone-${TONE[r.type] ?? "navy"}">${icon(r.type)}</span>
                        <a href="/admin/c/${r.type}/${r.id}/"
                          ><small>${def.title.split(" / ")[0]}</small>${def.label(r.data)}</a
                        >
                        <span class="badge ${status(r)}"
                          >${status(r) === "changed" ? "Changes" : "Not published"}</span
                        >
                      </li>`;
                    })}
                  </ul>
                  ${
                    waiting.length > SHOW
                      ? html`<p class="more-by-type">
                          <strong>All waiting, by kind:</strong>
                          ${TYPES.map((t) => [t, waiting.filter((r) => r.type === t.type).length] as const)
                            .filter(([, n]) => n > 0)
                            .map(
                              ([t, n]) =>
                                html`<a href="/admin/c/${t.type}/${t.fixed ? "" : "?show=waiting"}"
                                  >${t.title.split(" / ")[0]} <span class="count">${n}</span></a
                                >`,
                            )}
                        </p>`
                      : ""
                  }`
              : html`<p class="muted">${icon("check")} ${STATUS_TEXT.published}: everything is published.</p>`
          }
        </section>
      </div>`,
    { user: data.admin, here: "/admin/", ...messages(request) },
  );
};
