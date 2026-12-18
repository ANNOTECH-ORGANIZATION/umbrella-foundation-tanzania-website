/** Reading and writing content documents in D1 (migrations/0002_content.sql). */
import type { Env as SessionEnv } from "./session";
import type { MediaEnv } from "./media";
import { typeDef, LANGS, type Doc, type Lang } from "./types";

export interface Env extends SessionEnv, MediaEnv {
  /** Cloudflare Pages deploy hook: rebuilds the website after Publish (doc 08 §3a). */
  DEPLOY_HOOK_URL?: string;
}

export interface Row {
  id: string;
  type: string;
  data: Doc;
  published: Doc | null;
  updated_at: number;
  updated_by: string;
  published_at: number | null;
  published_by: string | null;
}

interface RawRow extends Omit<Row, "data" | "published"> {
  data: string;
  published: string | null;
}
const parse = (r: RawRow): Row => ({
  ...r,
  data: JSON.parse(r.data),
  published: r.published ? JSON.parse(r.published) : null,
});

export type Status = "published" | "changed" | "draft";
export const status = (r: Row): Status =>
  !r.published ? "draft" : JSON.stringify(r.published) === JSON.stringify(r.data) ? "published" : "changed";
export const STATUS_TEXT: Record<Status, string> = {
  published: "On the website / Kwenye tovuti",
  changed: "Changes not published yet / Mabadiliko hayajachapishwa",
  draft: "Not on the website / Haipo kwenye tovuti",
};

export async function getRow(env: Env, id: string): Promise<Row | null> {
  const r = await env.DB.prepare("SELECT * FROM content WHERE id = ?").bind(id).first<RawRow>();
  return r ? parse(r) : null;
}

export async function listRows(env: Env, type?: string): Promise<Row[]> {
  const q = type
    ? env.DB.prepare("SELECT * FROM content WHERE type = ?").bind(type)
    : env.DB.prepare("SELECT * FROM content");
  const { results } = await q.all<RawRow>();
  return results.map(parse);
}

const rid = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10);

/** Fixed pages have one id per language (homePage-sw); translated types share a group. */
export function newId(type: string, lang?: Lang, group?: string): string {
  if (type === "legalPage") return `legalPage-privacy-${lang}`;
  if (typeDef(type)?.fixed) return `${type}-${lang}`;
  if (typeDef(type)?.translated) return `${type}-${group}-${lang}`;
  return `${type}-${rid()}`;
}
export const newGroup = rid;

export async function insertRow(env: Env, id: string, type: string, data: Doc, by: string): Promise<void> {
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO content (id, type, data, created_at, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(id, type, JSON.stringify(data), now, now, by)
    .run();
}

export async function saveRow(env: Env, id: string, data: Doc, by: string): Promise<void> {
  await env.DB.prepare("UPDATE content SET data = ?, updated_at = ?, updated_by = ? WHERE id = ?")
    .bind(JSON.stringify(data), Date.now(), by, id)
    .run();
}

export async function publishRow(env: Env, id: string, by: string): Promise<void> {
  await env.DB.prepare("UPDATE content SET published = data, published_at = ?, published_by = ? WHERE id = ?")
    .bind(Date.now(), by, id)
    .run();
}

export async function unpublishRow(env: Env, id: string): Promise<void> {
  await env.DB.prepare(
    "UPDATE content SET published = NULL, published_at = NULL, published_by = NULL WHERE id = ?",
  )
    .bind(id)
    .run();
}

export async function deleteRow(env: Env, id: string): Promise<void> {
  await env.DB.prepare("DELETE FROM content WHERE id = ?").bind(id).run();
}

/** Another published document of the same type and language already uses this web address. */
export async function slugTaken(env: Env, row: Row): Promise<boolean> {
  const slug = row.data.slug;
  if (typeof slug !== "string" || !slug) return false;
  return (await listRows(env, row.type)).some(
    (r) =>
      r.id !== row.id &&
      r.published &&
      r.published.slug === slug &&
      r.published.language === row.data.language,
  );
}

/** Starts a rebuild of the website (it takes about 2 minutes). */
export async function rebuild(env: Env): Promise<boolean> {
  if (!env.DEPLOY_HOOK_URL) return false;
  try {
    const res = await fetch(env.DEPLOY_HOOK_URL, { method: "POST" });
    return res.ok;
  } catch {
    return false;
  }
}

export const otherLang = (l: unknown): Lang => (l === "en" ? "sw" : "en");
export { LANGS };
