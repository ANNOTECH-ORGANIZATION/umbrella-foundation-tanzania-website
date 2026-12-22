/** Server-rendered admin pages: plain HTML forms that work on any phone, no build step. */

export const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/** Tagged template that escapes every value unless it was made with `raw`. */
export class Raw {
  constructor(readonly html: string) {}
  toString() {
    return this.html;
  }
}
export const raw = (html: string) => new Raw(html);
export function html(strings: TemplateStringsArray, ...values: unknown[]): Raw {
  let out = strings[0]!;
  values.forEach((v, i) => {
    const one = (x: unknown): string =>
      x instanceof Raw ? x.html : Array.isArray(x) ? x.map(one).join("") : esc(x);
    out += one(v) + strings[i + 1]!;
  });
  return raw(out);
}

/** Headers for every admin response: never cached, never indexed, no scripts but our own. */
export const ADMIN_HEADERS: Record<string, string> = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data: blob:; script-src 'self'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
};

export interface PageUser {
  name: string;
  email: string;
}

/** Small line icons (24×24, stroke = currentColor). Decorative: always aria-hidden. */
const ICONS: Record<string, string> = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  story:
    '<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V20c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5Z"/><path d="M12 6v14.5"/>',
  homePage: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  aboutPage: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.5"/>',
  getInvolvedPage: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
  legalPage: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  siteNotice: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  timelineEvent: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  focusArea: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  location:
    '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  teamMember:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  partner:
    '<path d="M8 12.5 11 15.5a2 2 0 0 0 3 0l5-5"/><path d="m3 11 4-4 3 1 2-1.5L15 8l6 3"/><path d="M3 11v3l5 5"/>',
  admins:
    '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6Z"/><path d="m9 12 2 2 4-4"/>',
  password:
    '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9"/><path d="m17 6 2.5 2.5"/><path d="m15 8 2 2"/>',
  logout:
    '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17 5 12l5-5"/><path d="M5 12h11"/>',
  external:
    '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};

export const icon = (name: string) =>
  raw(
    `<svg class="i" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] ?? ICONS.chevron}</svg>`,
  );

/** Brand tone for each kind of content, so a tile, a list and its menu entry match. */
export const TONE: Record<string, string> = {
  story: "navy",
  homePage: "orange",
  aboutPage: "navy",
  getInvolvedPage: "green",
  legalPage: "orange",
  siteNotice: "yellow",
  timelineEvent: "navy",
  focusArea: "green",
  location: "orange",
  teamMember: "navy",
  partner: "green",
  admins: "navy",
  password: "orange",
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

type NavItem = [href: string, label: string, icon: string];
const NAV: [heading: string, items: NavItem[]][] = [
  ["", [["/admin/", "Home / Mwanzo", "home"]]],
  [
    "Content / Maudhui",
    [
      ["/admin/c/story/", "Stories / Hadithi", "story"],
      ["/admin/c/siteNotice/", "Site notice / Tangazo", "siteNotice"],
      ["/admin/c/timelineEvent/", "Timeline / Historia", "timelineEvent"],
      ["/admin/c/focusArea/", "Focus areas / Maeneo", "focusArea"],
      ["/admin/c/location/", "Places / Mahali", "location"],
      ["/admin/c/teamMember/", "Team / Timu", "teamMember"],
      ["/admin/c/partner/", "Partners / Washirika", "partner"],
    ],
  ],
  [
    "Pages / Kurasa",
    [
      ["/admin/c/homePage/", "Home page", "homePage"],
      ["/admin/c/aboutPage/", "About / Kuhusu", "aboutPage"],
      ["/admin/c/getInvolvedPage/", "Get Involved / Shiriki", "getInvolvedPage"],
      ["/admin/c/legalPage/", "Privacy / Faragha", "legalPage"],
    ],
  ],
  [
    "Accounts / Akaunti",
    [
      ["/admin/admins/", "Admins / Wasimamizi", "admins"],
      ["/admin/password/", "My password / Nenosiri", "password"],
    ],
  ],
];

export interface PageOpts {
  user?: PageUser;
  status?: number;
  notice?: string;
  error?: string;
  /** Menu entry to mark as the current page, e.g. "/admin/c/story/". */
  here?: string;
  /** Shown above the title, e.g. a back link. */
  crumb?: Raw;
  /** Shown under the title. */
  lead?: Raw | string;
  /** Shown to the right of the title, e.g. "+ New". */
  tools?: Raw;
  /** Icon next to the title. */
  icon?: string;
}

export function page(title: string, body: Raw, opts: PageOpts = {}): Response {
  const { user } = opts;
  const head = html`<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>${title} | Admin, The Umbrella Foundation Tanzania</title>
    <link rel="stylesheet" href="/admin-assets/admin.css" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <script src="/admin-assets/admin.js" defer></script>
  </head>`;
  const msgs = html`${opts.notice ? html`<p class="ok" role="status">${icon("check")}<span>${opts.notice}</span></p>` : ""}
  ${opts.error ? html`<p class="err" role="alert">${opts.error}</p>` : ""}`;

  // Login and other pages before signing in: one centred card next to the logo.
  if (!user) {
    const doc = html`<!doctype html>
      <html lang="en">
        ${head}
        <body class="auth">
          <main class="auth-box">
            <div class="auth-brand">
              <img
                src="/brand/logo-white.svg"
                alt="The Umbrella Foundation Tanzania"
                width="240"
                height="113"
              />
              <p>Website admin / Usimamizi wa tovuti</p>
            </div>
            <div class="auth-form">
              <h1>${title}</h1>
              ${msgs} ${body}
            </div>
          </main>
        </body>
      </html>`;
    return new Response(doc.html, { status: opts.status ?? 200, headers: ADMIN_HEADERS });
  }

  const here = opts.here ?? "";
  const doc = html`<!doctype html>
    <html lang="en">
      ${head}
      <body>
        <a class="skip" href="#main">Skip to content / Ruka hadi maudhui</a>
        <div class="shell">
          <aside class="side">
            <a class="logo" href="/admin/"
              ><img
                src="/brand/logo-white.svg"
                alt="The Umbrella Foundation Tanzania: admin home"
                width="180"
                height="85"
            /></a>
            <div class="me">
              <span class="avatar" aria-hidden="true">${initials(user.name)}</span>
              <span class="me-text"><strong>${user.name}</strong><small>Admin / Msimamizi</small></span>
            </div>
            <details class="menu" open>
              <summary><span class="menu-icon" aria-hidden="true"></span>Menu</summary>
              <div class="menu-panel">
                <nav aria-label="Admin menu">
                  ${NAV.map(([heading, items]) => {
                    const list = html`<ul>
                      ${items.map(
                        ([href, label, ic]) =>
                          html`<li>
                            <a href="${href}" ${href === here ? raw('aria-current="page"') : ""}
                              >${icon(ic)}<span>${label}</span></a
                            >
                          </li>`,
                      )}
                    </ul>`;
                    if (!heading) return html`<div class="nav-group">${list}</div>`;
                    const open = items.some(([href]) => href === here) || heading.startsWith("Content");
                    return html`<details class="nav-group" ${open ? raw("open") : ""}>
                      <summary>${heading}${icon("chevron")}</summary>
                      ${list}
                    </details>`;
                  })}
                </nav>
                <div class="side-foot">
                  <a href="/" class="site-link">${icon("external")}<span>Open the website</span></a>
                  <form method="post" action="/admin/logout/">
                    <button type="submit" class="link">${icon("logout")}<span>Log out / Toka</span></button>
                  </form>
                </div>
              </div>
            </details>
          </aside>
          <main id="main">
            ${opts.crumb ? html`<p class="crumb">${opts.crumb}</p>` : ""}
            <div class="page-head">
              ${opts.icon ? html`<span class="tile-ic tone-${TONE[opts.icon] ?? "navy"}">${icon(opts.icon)}</span>` : ""}
              <div class="page-title">
                <h1>${title}</h1>
                ${opts.lead ? html`<p class="lead">${opts.lead}</p>` : ""}
              </div>
              ${opts.tools ? html`<div class="page-tools">${opts.tools}</div>` : ""}
            </div>
            ${msgs} ${body}
          </main>
        </div>
      </body>
    </html>`;
  return new Response(doc.html, { status: opts.status ?? 200, headers: ADMIN_HEADERS });
}

/** Redirect after a form post (POST → redirect → GET), with an optional one-line message. */
export function redirect(
  request: Request,
  path: string,
  msg?: { notice?: string; error?: string },
): Response {
  const url = new URL(path, request.url);
  if (msg?.notice) url.searchParams.set("notice", msg.notice);
  if (msg?.error) url.searchParams.set("error", msg.error);
  return new Response(null, {
    status: 303,
    headers: { Location: url.pathname + url.search, "Cache-Control": "no-store" },
  });
}

export const messages = (request: Request) => {
  const q = new URL(request.url).searchParams;
  return {
    notice: q.get("notice")?.slice(0, 300) ?? undefined,
    error: q.get("error")?.slice(0, 300) ?? undefined,
  };
};
