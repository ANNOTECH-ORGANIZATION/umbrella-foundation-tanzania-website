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
