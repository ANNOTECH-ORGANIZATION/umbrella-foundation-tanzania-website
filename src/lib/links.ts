/**
 * Proof and source links must point at one post or document, not a whole site or profile.
 * The foundation's first answers had links like "https://instagram.com": on the website such
 * a link proves nothing. Used by the admin's publish checks and by the website build (no imports, so
 * both can use it).
 */
const POST: Record<string, RegExp> = {
  "instagram.com": /^\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/[\w-]+\/?$/,
  "tiktok.com": /^\/@[\w.]+\/(?:video|photo)\/\d+\/?$/,
  "vm.tiktok.com": /^\/[\w]+\/?$/,
  "vt.tiktok.com": /^\/[\w]+\/?$/,
  "facebook.com": /^\/(?:.+\/(?:posts|videos|photos)\/.+|share\/[\w/]+|watch\/?)$/,
  "youtube.com": /^\/(?:watch|shorts\/[\w-]+)\/?$/,
  "youtu.be": /^\/[\w-]+\/?$/,
  "x.com": /^\/\w+\/status\/\d+\/?$/,
  "twitter.com": /^\/\w+\/status\/\d+\/?$/,
};

/** Why a link is not a specific post or document, or null when it is fine. */
export function linkProblem(url: string | null | undefined): string | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return "This is not a full web address (it should start with https://).";
  }
  if (u.protocol !== "https:") return "Use a secure link that starts with https://.";
  const host = u.hostname.replace(/^(www|m)\./, "");
  const rule = POST[host];
  if (rule) {
    const ok =
      host === "youtube.com" && u.pathname.startsWith("/watch")
        ? u.searchParams.has("v")
        : rule.test(u.pathname);
    if (!ok)
      return `Paste the link to the post itself, not to ${host} or a profile. Open the post, tap Share → Copy link, and paste that.`;
    return null;
  }
  if (u.pathname === "/" || u.pathname === "")
    return "Paste the link to the page or document itself, not just the website's address.";
  return null;
}

export const isSpecificLink = (url: string | null | undefined): url is string => !!url && !linkProblem(url);
