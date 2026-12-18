/**
 * Guards every /admin/ page: a valid session is required (except on the login page), an
 * admin with a one-time password can only reach the change-password page, and form posts
 * must come from this site.
 */
import { currentAdmin, sameOrigin, type Admin, type Env } from "../_lib/session";
import { ADMIN_HEADERS, redirect } from "../_lib/html";

const PUBLIC = new Set(["/admin/login/"]);

export const onRequest: PagesFunction<Env, string, { admin: Admin }> = async (ctx) => {
  const { request } = ctx;
  const url = new URL(request.url);
  // One address per page: always with a trailing slash.
  if (!url.pathname.endsWith("/")) return redirect(request, url.pathname + "/" + url.search);
  if (request.method !== "GET" && request.method !== "HEAD" && request.method !== "POST")
    return new Response("Method not allowed", { status: 405, headers: ADMIN_HEADERS });
  if (request.method === "POST" && !sameOrigin(request))
    return new Response("Forbidden", { status: 403, headers: ADMIN_HEADERS });

  if (PUBLIC.has(url.pathname)) return ctx.next();

  const admin = await currentAdmin(request, ctx.env);
  if (!admin) return redirect(request, "/admin/login/");
  if (admin.must_change && url.pathname !== "/admin/password/" && url.pathname !== "/admin/logout/")
    return redirect(request, "/admin/password/");
  ctx.data.admin = admin;
  return ctx.next();
};
