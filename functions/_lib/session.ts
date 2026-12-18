/**
 * Admin sessions. The browser gets a random token in an HttpOnly, Secure, SameSite=Strict
 * cookie; the database keeps only its SHA-256. Sessions last 12 hours.
 */
export interface Env {
  DB: D1Database;
}

export interface Admin {
  id: number;
  email: string;
  name: string;
  must_change: number;
}

export const COOKIE = "__Host-uft_admin";
export const SESSION_MS = 12 * 60 * 60 * 1000;

const hex = (buf: ArrayBuffer) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
export const sha256 = async (s: string) =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

function cookieValue(request: Request): string | null {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === COOKIE) return v.join("=") || null;
  }
  return null;
}

export async function currentAdmin(request: Request, env: Env): Promise<Admin | null> {
  const token = cookieValue(request);
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return env.DB.prepare(
    `SELECT a.id, a.email, a.name, a.must_change FROM sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(await sha256(token), Date.now())
    .first<Admin>();
}

export async function startSession(env: Env, adminId: number): Promise<string> {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now),
    env.DB.prepare(
      "INSERT INTO sessions (token_hash, admin_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    ).bind(await sha256(token), adminId, now, now + SESSION_MS),
  ]);
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_MS / 1000}`;
}

export async function endSession(request: Request, env: Env): Promise<string> {
  const token = cookieValue(request);
  if (token)
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(await sha256(token))
      .run();
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export async function audit(env: Env, actor: string, action: string, detail = ""): Promise<void> {
  await env.DB.prepare("INSERT INTO audit (at, actor, action, detail) VALUES (?, ?, ?, ?)")
    .bind(Date.now(), actor, action, detail.slice(0, 500))
    .run();
}

/** Form posts must come from this site (with SameSite=Strict cookies, a second guard against CSRF). */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  if (origin && origin !== "null") return origin === new URL(request.url).origin;
  return request.headers.get("Sec-Fetch-Site") === "same-origin";
}

/** Address used for the per-network failure count. */
export const clientIp = (request: Request) => request.headers.get("CF-Connecting-IP") ?? "local";
