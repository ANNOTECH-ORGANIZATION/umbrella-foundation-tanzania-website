/** GET /media/<key>: photos uploaded in the admin (R2 bucket MEDIA). */
import type { MediaEnv } from "../_lib/media";

export const onRequestGet: PagesFunction<MediaEnv> = async ({ params, request, env }) => {
  const key = (params.path as string[] | undefined)?.join("/") ?? "";
  if (!/^img\/\d{4}-\d{2}\/[0-9a-f-]{36}(-800)?\.(jpg|png|webp)$/.test(key))
    return new Response("Not found", { status: 404 });
  // A small copy may not exist (uploaded without JavaScript): fall back to the full photo.
  let obj = await env.MEDIA.get(key);
  if (!obj && key.includes("-800.")) obj = await env.MEDIA.get(key.replace("-800.", "."));
  if (!obj) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("ETag", obj.httpEtag);
  headers.set("X-Content-Type-Options", "nosniff");
  if (request.headers.get("If-None-Match") === obj.httpEtag)
    return new Response(null, { status: 304, headers });
  return new Response(obj.body, { headers });
};
