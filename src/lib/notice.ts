import type { SiteNotice } from "./types";

/**
 * A notice shows from its start date to its end date (inclusive). The site is static, so a
 * notice appears or disappears at the next rebuild after those dates: any publish rebuilds, and
 * the nightly rebuild (.github/workflows/nightly-rebuild.yml) runs just after midnight in Tanzania.
 */
export function isNoticeShown(n: SiteNotice | null | undefined, today: string): n is SiteNotice {
  if (!n || !n.message.trim()) return false;
  if (n.from && n.from > today) return false;
  if (n.until && n.until < today) return false;
  return true;
}

/** Today's date in Tanzania (UTC+3), as YYYY-MM-DD. */
export const todayInTanzania = (now = new Date()) =>
  new Date(now.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
