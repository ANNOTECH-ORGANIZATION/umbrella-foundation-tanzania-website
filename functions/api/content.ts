/**
 * GET /api/content: everything admins have published, for the website build only
 * (src/lib/content.ts). Requires `Authorization: Bearer <CONTENT_TOKEN>`; drafts and unsaved
 * work are never included.
 */
interface Env {
  DB: D1Database;
  CONTENT_TOKEN?: string;
}

const enc = new TextEncoder();
/** Compares two secrets without leaking, through timing, how much of a guess was right. */
async function sameSecret(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  const u = new Uint8Array(x!);
  const v = new Uint8Array(y!);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i]! ^ v[i]!;
  return diff === 0;
}

const HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
  "X-Content-Type-Options": "nosniff",
};

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const given = request.headers.get("Authorization")?.replace(/^Bearer\s+/, "") ?? "";
  if (
    !env.CONTENT_TOKEN ||
    env.CONTENT_TOKEN.length < 32 ||
    !given ||
    !(await sameSecret(given, env.CONTENT_TOKEN))
  )
    return new Response("Unauthorized", { status: 401, headers: HEADERS });
  const { results } = await env.DB.prepare(
    "SELECT id, type, published FROM content WHERE published IS NOT NULL ORDER BY id",
  ).all<{
    id: string;
    type: string;
    published: string;
  }>();
  const items = results.map((r) => ({ id: r.id, type: r.type, data: JSON.parse(r.published) }));
  return Response.json({ generated: new Date().toISOString(), items }, { headers: HEADERS });
};
