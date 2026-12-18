/**
 * The admin's simple text format for longer texts (story body, About, Privacy):
 * a blank line starts a new paragraph, a line starting with "## " is a heading, and
 * _words between underscores_ are shown in italics. Everything else is plain text.
 */
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const inline = (s: string) => esc(s).replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s.,;:!?)])/g, "$1<em>$2</em>");

export function richToHtml(text: string | null | undefined): string {
  return (text ?? "")
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) =>
      b.startsWith("## ")
        ? `<h2>${inline(b.slice(3).trim())}</h2>`
        : `<p>${inline(b.replace(/\s*\n\s*/g, " "))}</p>`,
    )
    .join("");
}

/** The other way, for importing the seed's HTML (<p>, <h2>, <em> only). */
export function htmlToRich(html: string | null | undefined): string {
  const un = (s: string) =>
    s
      .replace(/<em>([\s\S]*?)<\/em>/g, "_$1_")
      .replace(/<[^>]+>/g, "")
      .replace(/&#39;|&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  return [...(html ?? "").matchAll(/<(p|h2)>([\s\S]*?)<\/\1>/g)]
    .map(([, tag, inner]) => (tag === "h2" ? `## ${un(inner!)}` : un(inner!)))
    .join("\n\n");
}
