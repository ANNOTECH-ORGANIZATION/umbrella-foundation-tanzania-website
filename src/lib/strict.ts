import { linkProblem } from "../../studio/lib/links";

/**
 * Production content guard (R-CON-04, R-DON-02). When STRICT_CONTENT=true the build
 * throws instead of rendering placeholder content or unverified payment details.
 */
export const strict = String(import.meta.env.STRICT_CONTENT ?? process.env.STRICT_CONTENT) === "true";

export function assertPublishable(what: string, isPlaceholder: boolean | undefined): void {
  if (strict && isPlaceholder) {
    throw new Error(
      `[content guard] "${what}" is placeholder content and cannot be published. See docs/01-project-plan.md §5.`,
    );
  }
}

/**
 * A proof or source link as the site shows it: only a link to one post or document
 * (studio/lib/links.ts). A vague link is left out; a production build stops on it instead.
 */
export function shownLink(what: string, url: string | null | undefined): string | null {
  if (!url) return null;
  const problem = linkProblem(url);
  if (!problem) return url;
  if (strict) throw new Error(`[content guard] ${what}: "${url}" is not a link to one post. ${problem}`);
  return null;
}
