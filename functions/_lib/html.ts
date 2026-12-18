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

const NAV: [string, string][] = [
  ["/admin/", "Home / Mwanzo"],
  ["/admin/admins/", "Admins / Wasimamizi"],
];

export function page(
  title: string,
  body: Raw,
  opts: { user?: PageUser; status?: number; notice?: string; error?: string } = {},
): Response {
  const { user } = opts;
  const doc = html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <title>${title} | Admin, The Umbrella Foundation Tanzania</title>
        <link rel="stylesheet" href="/admin-assets/admin.css" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body>
        <header class="bar">
          <a class="brand" href="/admin/">Umbrella Admin</a>
          ${
            user
              ? html`<nav>${NAV.map(([href, label]) => html`<a href="${href}">${label}</a>`)}</nav>
                  <form method="post" action="/admin/logout/" class="who">
                    <span>${user.name}</span>
                    <button type="submit" class="link">Log out / Toka</button>
                  </form>`
              : ""
          }
        </header>
        <main>
          ${opts.notice ? html`<p class="ok" role="status">${opts.notice}</p>` : ""}
          ${opts.error ? html`<p class="err" role="alert">${opts.error}</p>` : ""}
          <h1>${title}</h1>
          ${body}
        </main>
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
